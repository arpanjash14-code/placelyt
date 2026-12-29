package com.placelyt.placelyt.ai.embedding;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

/**
 * Orchestrates semantic embedding generation with automatic deterministic local fallback.
 * Guarantees an L2-normalized vector for every non-blank input.
 */
@Service
public class EmbeddingService {

    private static final Logger logger = LoggerFactory.getLogger(EmbeddingService.class);

    private final EmbeddingProperties embeddingProperties;
    private final OpenRouterEmbeddingProvider remoteProvider;
    private final DeterministicLocalEmbeddingProvider localProvider;

    public EmbeddingService(
            EmbeddingProperties embeddingProperties,
            OpenRouterEmbeddingProvider remoteProvider,
            DeterministicLocalEmbeddingProvider localProvider) {
        this.embeddingProperties = embeddingProperties;
        this.remoteProvider = remoteProvider;
        this.localProvider = localProvider;
    }

    /**
     * Generates an L2-normalized semantic vector for the given text.
     * Uses the configured remote provider when enabled and available, automatically
     * falling back to DeterministicLocalEmbeddingProvider on any network/timeout error.
     */
    public EmbeddingResult embed(String text) {
        if (shouldUseRemoteProvider()) {
            try {
                float[] vector = remoteProvider.embed(text);
                return new EmbeddingResult(
                        vector,
                        remoteProvider.providerName(),
                        remoteProvider.modelName(),
                        vector.length
                );
            } catch (Exception ex) {
                logger.warn(
                        "Remote embedding failed ({}); falling back to deterministic local embeddings",
                        ex.getMessage()
                );
            }
        }

        float[] vector = localProvider.embed(text);
        return new EmbeddingResult(
                vector,
                localProvider.providerName(),
                localProvider.modelName(),
                vector.length
        );
    }

    public String getActiveProviderName() {
        return shouldUseRemoteProvider()
                ? remoteProvider.providerName()
                : localProvider.providerName();
    }

    public String getActiveModelName() {
        return shouldUseRemoteProvider()
                ? remoteProvider.modelName()
                : localProvider.modelName();
    }

    private boolean shouldUseRemoteProvider() {
        String configured = embeddingProperties.getProvider();
        boolean wantsRemote = "openrouter".equalsIgnoreCase(configured)
                || "remote".equalsIgnoreCase(configured);
        return wantsRemote && remoteProvider.isAvailable();
    }
}
