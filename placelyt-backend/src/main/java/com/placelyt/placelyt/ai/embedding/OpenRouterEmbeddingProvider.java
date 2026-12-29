package com.placelyt.placelyt.ai.embedding;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.HashMap;
import java.util.Map;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;

/**
 * OpenAI-compatible / OpenRouter remote embedding provider using Java 17 HttpClient
 * with a hard wall-clock timeout.
 */
@Component
public class OpenRouterEmbeddingProvider implements EmbeddingProvider {

    private static final Logger logger = LoggerFactory.getLogger(OpenRouterEmbeddingProvider.class);
    public static final String PROVIDER_NAME = "openrouter";

    private final EmbeddingProperties embeddingProperties;
    private final HttpClient httpClient;
    private final ObjectMapper objectMapper;

    public OpenRouterEmbeddingProvider(EmbeddingProperties embeddingProperties) {
        this.embeddingProperties = embeddingProperties;
        this.objectMapper = new ObjectMapper();
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofMillis(Math.max(1000, embeddingProperties.getConnectTimeout())))
                .build();
    }

    @Override
    public String providerName() {
        return PROVIDER_NAME;
    }

    @Override
    public String modelName() {
        String configured = embeddingProperties.getModel();
        return (configured == null || configured.isBlank())
                ? "openai/text-embedding-3-small"
                : configured.trim();
    }

    @Override
    public boolean isAvailable() {
        return embeddingProperties.isEnabled()
                && embeddingProperties.getApiKey() != null
                && !embeddingProperties.getApiKey().isBlank()
                && embeddingProperties.getBaseUrl() != null
                && !embeddingProperties.getBaseUrl().isBlank();
    }

    @Override
    public float[] embed(String text) {
        if (!isAvailable()) {
            throw new IllegalStateException("Remote embedding provider is not configured");
        }
        if (text == null || text.isBlank()) {
            throw new IllegalArgumentException("Input text for embedding must not be blank");
        }

        String baseUrl = embeddingProperties.getBaseUrl().replaceAll("/+$", "");
        String url = baseUrl + "/embeddings";

        Map<String, Object> payload = new HashMap<>();
        payload.put("model", modelName());
        payload.put("input", text);

        long totalTimeoutMs = Math.max(2000, embeddingProperties.getReadTimeout());
        CompletableFuture<HttpResponse<String>> future = null;

        try {
            String jsonBody = objectMapper.writeValueAsString(payload);

            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(url))
                    .timeout(Duration.ofMillis(totalTimeoutMs))
                    .header("Content-Type", "application/json")
                    .header("Authorization", "Bearer " + embeddingProperties.getApiKey())
                    .POST(HttpRequest.BodyPublishers.ofString(jsonBody))
                    .build();

            logger.debug("Requesting remote embedding from model='{}' (timeout={}ms)", modelName(), totalTimeoutMs);

            future = httpClient.sendAsync(request, HttpResponse.BodyHandlers.ofString());
            HttpResponse<String> response = future.get(totalTimeoutMs, TimeUnit.MILLISECONDS);

            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                throw new IllegalStateException("Embedding provider returned HTTP " + response.statusCode());
            }

            JsonNode root = objectMapper.readTree(response.body());
            JsonNode embeddingNode = root.path("data").path(0).path("embedding");

            if (!embeddingNode.isArray() || embeddingNode.isEmpty()) {
                throw new IllegalStateException("Embedding provider response missing data[0].embedding array");
            }

            float[] vector = new float[embeddingNode.size()];
            for (int i = 0; i < embeddingNode.size(); i++) {
                vector[i] = (float) embeddingNode.get(i).asDouble();
            }

            return VectorMath.l2Normalize(vector);

        } catch (TimeoutException e) {
            if (future != null) {
                future.cancel(true);
            }
            throw new IllegalStateException("Embedding request timed out after " + totalTimeoutMs + " ms", e);
        } catch (InterruptedException e) {
            if (future != null) {
                future.cancel(true);
            }
            Thread.currentThread().interrupt();
            throw new IllegalStateException("Embedding request interrupted", e);
        } catch (IllegalStateException e) {
            throw e;
        } catch (Exception e) {
            throw new IllegalStateException("Embedding request failed: " + e.getMessage(), e);
        }
    }
}
