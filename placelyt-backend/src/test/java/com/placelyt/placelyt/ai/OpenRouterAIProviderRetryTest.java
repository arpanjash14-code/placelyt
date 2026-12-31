package com.placelyt.placelyt.ai;

import com.placelyt.placelyt.ai.observability.AiTelemetryService;
import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;

import java.io.OutputStream;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.atomic.AtomicInteger;

import static org.junit.jupiter.api.Assertions.*;

class OpenRouterAIProviderRetryTest {

    private HttpServer server;

    @AfterEach
    void tearDown() {
        if (server != null) {
            server.stop(0);
        }
    }

    @Test
    void retriesTransient503AndRecordsTelemetryTokensOnSuccess() throws Exception {
        AtomicInteger attempts = new AtomicInteger(0);
        server = HttpServer.create(new InetSocketAddress(InetAddress.getLoopbackAddress(), 0), 0);
        server.createContext("/chat/completions", exchange -> {
            int n = attempts.incrementAndGet();
            if (n == 1) {
                byte[] err = "{\"error\":\"overloaded\"}".getBytes(StandardCharsets.UTF_8);
                exchange.sendResponseHeaders(503, err.length);
                try (OutputStream os = exchange.getResponseBody()) {
                    os.write(err);
                }
            } else {
                String okJson = """
                        {
                          "choices": [{"message": {"content": "Retry succeeded!"}}],
                          "usage": {"prompt_tokens": 120, "completion_tokens": 45}
                        }
                        """;
                byte[] ok = okJson.getBytes(StandardCharsets.UTF_8);
                exchange.getResponseHeaders().add("Content-Type", "application/json");
                exchange.sendResponseHeaders(200, ok.length);
                try (OutputStream os = exchange.getResponseBody()) {
                    os.write(ok);
                }
            }
        });
        server.start();

        AIProperties props = buildProps(server.getAddress().getPort());
        AiTelemetryService telemetry = new AiTelemetryService(props);
        OpenRouterAIProvider provider = new OpenRouterAIProvider(props, telemetry);

        String result = provider.generateResponse("system", "user");

        assertEquals("Retry succeeded!", result);
        assertEquals(2, attempts.get());

        AiTelemetryService.AiObservabilitySnapshot snap = telemetry.getSnapshot();
        assertEquals(1, snap.totalCalls());
        assertEquals(1, snap.successfulCalls());
        assertEquals(1, snap.totalRetries());
        assertEquals(120, snap.totalPromptTokens());
        assertEquals(45, snap.totalCompletionTokens());
    }

    @Test
    void doesNotRetryNonTransient401Errors() throws Exception {
        AtomicInteger attempts = new AtomicInteger(0);
        server = HttpServer.create(new InetSocketAddress(InetAddress.getLoopbackAddress(), 0), 0);
        server.createContext("/chat/completions", exchange -> {
            attempts.incrementAndGet();
            byte[] err = "{\"error\":\"unauthorized\"}".getBytes(StandardCharsets.UTF_8);
            exchange.sendResponseHeaders(401, err.length);
            try (OutputStream os = exchange.getResponseBody()) {
                os.write(err);
            }
        });
        server.start();

        AIProperties props = buildProps(server.getAddress().getPort());
        AiTelemetryService telemetry = new AiTelemetryService(props);
        OpenRouterAIProvider provider = new OpenRouterAIProvider(props, telemetry);

        IllegalStateException ex = assertThrows(
                IllegalStateException.class,
                () -> provider.generateResponse("system", "user")
        );
        assertTrue(ex.getMessage().contains("401"));
        assertEquals(1, attempts.get());
        assertEquals(1, telemetry.getSnapshot().failedCalls());
        assertEquals(0, telemetry.getSnapshot().totalRetries());
    }

    private AIProperties buildProps(int port) throws Exception {
        String loopback = InetAddress.getLoopbackAddress().getHostAddress();
        URI baseUri = new URI("http", null, loopback, port, "", null, null);
        AIProperties props = new AIProperties();
        props.setEnabled(true);
        props.setProvider("openrouter");
        props.setApiKey("test-key");
        props.setModel("test-model");
        props.setBaseUrl(baseUri.toString());
        props.setConnectTimeout(2000);
        props.setReadTimeout(5000);
        props.setMaxRetries(2);
        props.setRetryBackoffMs(50);
        return props;
    }
}
