package com.placelyt.placelyt.ai;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Component
@Profile("openrouter")
public class OpenRouterAIProvider implements AIProvider {

    private static final Logger logger =
            LoggerFactory.getLogger(OpenRouterAIProvider.class);

    private final AIProperties aiProperties;
    private final HttpClient httpClient;
    private final ObjectMapper objectMapper;

    public OpenRouterAIProvider(
            AIProperties aiProperties) {

        this.aiProperties = aiProperties;
        this.objectMapper = new ObjectMapper();
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofMillis(
                        Math.max(1000, aiProperties.getConnectTimeout())
                ))
                .build();
    }

    @Override
    public String generateResponse(
            String systemPrompt,
            String userPrompt) {

        if (!aiProperties.isEnabled()) {
            throw new IllegalStateException(
                    "AI integration is disabled"
            );
        }

        if (aiProperties.getApiKey() == null ||
                aiProperties.getApiKey().isBlank()) {

            throw new IllegalStateException(
                    "AI API key is not configured"
            );
        }

        if (aiProperties.getBaseUrl() == null ||
                aiProperties.getBaseUrl().isBlank()) {

            throw new IllegalStateException(
                    "AI base URL is not configured"
            );
        }

        if (aiProperties.getModel() == null ||
                aiProperties.getModel().isBlank()) {

            throw new IllegalStateException(
                    "AI model is not configured"
            );
        }

        String url =
                aiProperties.getBaseUrl()
                        + "/chat/completions";

        Map<String, Object> systemMessage =
                new HashMap<>();

        systemMessage.put("role", "system");
        systemMessage.put("content", systemPrompt);

        Map<String, Object> userMessage =
                new HashMap<>();

        userMessage.put("role", "user");
        userMessage.put("content", userPrompt);

        Map<String, Object> requestBody =
                new HashMap<>();

        requestBody.put(
                "model",
                aiProperties.getModel()
        );

        requestBody.put(
                "messages",
                List.of(
                        systemMessage,
                        userMessage
                )
        );

        requestBody.put("temperature", 0.3);
        requestBody.put("max_tokens", 1200);

        long totalTimeoutMs = Math.max(2000, aiProperties.getReadTimeout());
        String response;
        java.util.concurrent.CompletableFuture<HttpResponse<String>> future = null;
        try {
            String jsonBody = objectMapper.writeValueAsString(requestBody);

            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(url))
                    .timeout(Duration.ofMillis(totalTimeoutMs))
                    .header("Content-Type", "application/json")
                    .header("Authorization", "Bearer " + aiProperties.getApiKey())
                    .POST(HttpRequest.BodyPublishers.ofString(jsonBody))
                    .build();

            logger.info(
                    "Sending AI request to provider='{}', model='{}' (hard timeout={} ms)",
                    aiProperties.getProvider(),
                    aiProperties.getModel(),
                    totalTimeoutMs
            );

            future = httpClient.sendAsync(
                    request,
                    HttpResponse.BodyHandlers.ofString()
            );

            HttpResponse<String> httpResponse = future.get(
                    totalTimeoutMs,
                    java.util.concurrent.TimeUnit.MILLISECONDS
            );

            logger.info(
                    "AI provider='{}' returned HTTP status={}",
                    aiProperties.getProvider(),
                    httpResponse.statusCode()
            );

            if (httpResponse.statusCode() < 200 || httpResponse.statusCode() >= 300) {
                throw new IllegalStateException(
                        "AI provider returned HTTP " + httpResponse.statusCode()
                );
            }

            response = httpResponse.body();
        } catch (java.util.concurrent.TimeoutException exception) {
            if (future != null) {
                future.cancel(true);
            }
            throw new IllegalStateException(
                    "AI provider exceeded total timeout of " + totalTimeoutMs + " ms",
                    exception
            );
        } catch (InterruptedException exception) {
            if (future != null) {
                future.cancel(true);
            }
            Thread.currentThread().interrupt();
            throw new IllegalStateException(
                    "AI provider request was interrupted",
                    exception
            );
        } catch (IllegalStateException exception) {
            throw exception;
        } catch (Exception exception) {
            throw new IllegalStateException(
                    "AI provider request failed: " + exception.getMessage(),
                    exception
            );
        }

        if (response == null ||
                response.isBlank()) {

            throw new IllegalStateException(
                    "AI provider returned an empty response"
            );
        }

        try {

            JsonNode root =
                    objectMapper.readTree(response);

            JsonNode content =
                    root.path("choices")
                            .path(0)
                            .path("message")
                            .path("content");

            if (content.isMissingNode() ||
                    content.isNull() ||
                    content.asText().isBlank()) {

                throw new IllegalStateException(
                        "AI provider response did not contain message content"
                );
            }

            return content.asText();

        } catch (Exception exception) {

            throw new IllegalStateException(
                    "Failed to parse AI provider response",
                    exception
            );
        }
    }
}
