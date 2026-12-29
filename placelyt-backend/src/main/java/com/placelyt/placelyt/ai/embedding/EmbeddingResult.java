package com.placelyt.placelyt.ai.embedding;

/**
 * Immutable embedding result carrying the L2-normalized vector and provenance metadata.
 */
public record EmbeddingResult(
        float[] vector,
        String providerName,
        String modelName,
        int dimensions
) {
}
