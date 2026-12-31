package com.placelyt.placelyt.ai;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.placelyt.placelyt.ai.observability.AiTelemetryService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;

@Component
@Profile("openrouter")
public class OpenRouterAIProvider implements AIProvider {

    private static final Logger logger =
            LoggerFactory.getLogger(OpenRouterAIProvider.class);

    private final AIProperties aiProperties;
    private final AiTelemetryService aiTelemetryService;
    private final HttpClient httpClient;
    private final ObjectMapper objectMapper;

    public OpenRouterAIProvider(AIProperties aiProperties) {
        this(aiProperties, new AiTelemetryService(aiProperties));
    }

    @Autowired
    public OpenRouterAIProvider(
            AIProperties aiProperties,
            AiTelemetryService aiTelemetryService) {

        this.aiProperties = aiProperties;
        this.aiTelemetryService = aiTelemetryService;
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
            throw new IllegalStateException("AI integration is disabled");
        }
        if (aiProperties.getApiKey() == null || aiProperties.getApiKey().isBlank()) {
            throw new IllegalStateException("AI API key is not configured");
        }
        if (aiProperties.getBaseUrl() == null || aiProperties.getBaseUrl().isBlank()) {
            throw new IllegalStateException("AI base URL is not configured");
        }
        if (aiProperties.getModel() == null || aiProperties.getModel().isBlank()) {
            throw new IllegalStateException("AI model is not configured");
        }

        String url = aiProperties.getBaseUrl() + "/chat/completions";

        Map<String, Object> systemMessage = new HashMap<>();
        systemMessage.put("role", "system");
        systemMessage.put("content", systemPrompt);

        Map<String, Object> userMessage = new HashMap<>();
        userMessage.put("role", "user");
        userMessage.put("content", userPrompt);

        Map<String, Object> requestBody = new HashMap<>();
        requestBody.put("model", aiProperties.getModel());
        requestBody.put("messages", List.of(systemMessage, userMessage));
        requestBody.put("temperature", 0.3);
        requestBody.put("max_tokens", 1200);

        final String jsonBody;
        try {
            jsonBody = objectMapper.writeValueAsString(requestBody);
        } catch (Exception ex) {
            throw new IllegalStateException("Failed to serialize AI request payload", ex);
        }

        long totalTimeoutMs = Math.max(2000, aiProperties.getReadTimeout());
        int maxRetries = Math.max(0, Math.min(3, aiProperties.getMaxRetries()));
        long baseBackoffMs = Math.max(50, aiProperties.getRetryBackoffMs());
        long startNanos = System.nanoTime();
        long deadlineNanos = startNanos + TimeUnit.MILLISECONDS.toNanos(totalTimeoutMs);

        int attempt = 0;
        int lastStatus = 0;
        String responseBody = null;

        while (true) {
            long remainingMs = TimeUnit.NANOSECONDS.toMillis(deadlineNanos - System.nanoTime());
            if (remainingMs <= 100) {
                long elapsedMs = elapsedMs(startNanos);
                aiTelemetryService.recordFailure(
                        aiProperties.getProvider(), aiProperties.getModel(),
                        lastStatus, elapsedMs, attempt, true, "TIMEOUT"
                );
                throw new IllegalStateException(
                        "AI provider exceeded total timeout of " + totalTimeoutMs + " ms"
                );
            }

            CompletableFuture<HttpResponse<String>> future = null;
            try {
                HttpRequest request = HttpRequest.newBuilder()
                        .uri(URI.create(url))
                        .timeout(Duration.ofMillis(remainingMs))
                        .header("Content-Type", "application/json")
                        .header("Authorization", "Bearer " + aiProperties.getApiKey())
                        .POST(HttpRequest.BodyPublishers.ofString(jsonBody))
                        .build();

                logger.info(
                        "Sending AI request to provider='{}', model='{}', attempt={}/{} (remaining budget={} ms)",
                        aiProperties.getProvider(),
                        aiProperties.getModel(),
                        attempt + 1,
                        maxRetries + 1,
                        remainingMs
                );

                future = httpClient.sendAsync(request, HttpResponse.BodyHandlers.ofString());
                HttpResponse<String> httpResponse = future.get(remainingMs, TimeUnit.MILLISECONDS);
                lastStatus = httpResponse.statusCode();

                if (lastStatus >= 200 && lastStatus < 300) {
                    responseBody = httpResponse.body();
                    break;
                }

                if (isRetryableStatus(lastStatus) && attempt < maxRetries) {
                    logger.warn(
                            "AI provider returned transient HTTP {}; retrying (attempt {}/{})",
                            lastStatus, attempt + 1, maxRetries + 1
                    );
                    sleepBackoff(baseBackoffMs, attempt, deadlineNanos);
                    attempt++;
                    continue;
                }

                aiTelemetryService.recordFailure(
                        aiProperties.getProvider(), aiProperties.getModel(),
                        lastStatus, elapsedMs(startNanos), attempt, false, "HTTP_" + lastStatus
                );
                throw new IllegalStateException("AI provider returned HTTP " + lastStatus);

            } catch (TimeoutException exception) {
                if (future != null) {
                    future.cancel(true);
                }
                aiTelemetryService.recordFailure(
                        aiProperties.getProvider(), aiProperties.getModel(),
                        lastStatus, elapsedMs(startNanos), attempt, true, "TIMEOUT"
                );
                throw new IllegalStateException(
                        "AI provider exceeded total timeout of " + totalTimeoutMs + " ms",
                        exception
                );
            } catch (InterruptedException exception) {
                if (future != null) {
                    future.cancel(true);
                }
                Thread.currentThread().interrupt();
                aiTelemetryService.recordFailure(
                        aiProperties.getProvider(), aiProperties.getModel(),
                        lastStatus, elapsedMs(startNanos), attempt, false, "INTERRUPTED"
                );
                throw new IllegalStateException("AI provider request was interrupted", exception);
            } catch (ExecutionException exception) {
                Throwable cause = exception.getCause();
                if (cause instanceof IOException && attempt < maxRetries) {
                    logger.warn(
                            "AI provider network error ({}); retrying (attempt {}/{})",
                            cause.getMessage(), attempt + 1, maxRetries + 1
                    );
                    try {
                        sleepBackoff(baseBackoffMs, attempt, deadlineNanos);
                    } catch (InterruptedException ie) {
                        Thread.currentThread().interrupt();
                        aiTelemetryService.recordFailure(
                                aiProperties.getProvider(), aiProperties.getModel(),
                                lastStatus, elapsedMs(startNanos), attempt, false, "INTERRUPTED"
                        );
                        throw new IllegalStateException("AI provider request was interrupted", ie);
                    }
                    attempt++;
                    continue;
                }
                aiTelemetryService.recordFailure(
                        aiProperties.getProvider(), aiProperties.getModel(),
                        lastStatus, elapsedMs(startNanos), attempt, false, "IO_ERROR"
                );
                throw new IllegalStateException(
                        "AI provider request failed: " + (cause != null ? cause.getMessage() : exception.getMessage()),
                        exception
                );
            } catch (IllegalStateException exception) {
                throw exception;
            } catch (Exception exception) {
                aiTelemetryService.recordFailure(
                        aiProperties.getProvider(), aiProperties.getModel(),
                        lastStatus, elapsedMs(startNanos), attempt, false, "CLIENT_ERROR"
                );
                throw new IllegalStateException(
                        "AI provider request failed: " + exception.getMessage(),
                        exception
                );
            }
        }

        if (responseBody == null || responseBody.isBlank()) {
            aiTelemetryService.recordFailure(
                    aiProperties.getProvider(), aiProperties.getModel(),
                    lastStatus, elapsedMs(startNanos), attempt, false, "EMPTY_BODY"
            );
            throw new IllegalStateException("AI provider returned an empty response");
        }

        try {
            JsonNode root = objectMapper.readTree(responseBody);
            JsonNode content = root.path("choices").path(0).path("message").path("content");

            if (content.isMissingNode() || content.isNull() || content.asText().isBlank()) {
                aiTelemetryService.recordFailure(
                        aiProperties.getProvider(), aiProperties.getModel(),
                        lastStatus, elapsedMs(startNanos), attempt, false, "MISSING_CONTENT"
                );
                throw new IllegalStateException("AI provider response did not contain message content");
            }

            String outputText = content.asText();
            JsonNode usage = root.path("usage");
            long promptTokens = usage.path("prompt_tokens").asLong(-1);
            long completionTokens = usage.path("completion_tokens").asLong(-1);
            if (promptTokens < 0) {
                promptTokens = aiTelemetryService.estimateTokens(systemPrompt)
                        + aiTelemetryService.estimateTokens(userPrompt);
            }
            if (completionTokens < 0) {
                completionTokens = aiTelemetryService.estimateTokens(outputText);
            }

            long totalMs = elapsedMs(startNanos);
            aiTelemetryService.recordSuccess(
                    aiProperties.getProvider(),
                    aiProperties.getModel(),
                    lastStatus,
                    totalMs,
                    attempt,
                    promptTokens,
                    completionTokens
            );

            logger.info(
                    "AI provider='{}' succeeded in {} ms (retries={}, promptTokens={}, completionTokens={})",
                    aiProperties.getProvider(), totalMs, attempt, promptTokens, completionTokens
            );

            return outputText;

        } catch (IllegalStateException exception) {
            throw exception;
        } catch (Exception exception) {
            aiTelemetryService.recordFailure(
                    aiProperties.getProvider(), aiProperties.getModel(),
                    lastStatus, elapsedMs(startNanos), attempt, false, "PARSE_ERROR"
            );
            throw new IllegalStateException("Failed to parse AI provider response", exception);
        }
    }

    private boolean isRetryableStatus(int status) {
        return status == 429 || status == 502 || status == 503 || status == 504;
    }

    private void sleepBackoff(long baseBackoffMs, int attempt, long deadlineNanos) throws InterruptedException {
        long delayMs = baseBackoffMs * (1L << attempt);
        long remainingMs = TimeUnit.NANOSECONDS.toMillis(deadlineNanos - System.nanoTime());
        long cappedDelay = Math.min(delayMs, Math.max(0L, remainingMs - 250L));
        if (cappedDelay > 0) {
            Thread.sleep(cappedDelay);
        }
    }

    private long elapsedMs(long startNanos) {
        return TimeUnit.NANOSECONDS.toMillis(System.nanoTime() - startNanos);
    }
}
