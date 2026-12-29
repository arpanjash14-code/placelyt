package com.placelyt.placelyt.ai.embedding;

/**
 * Pluggable contract for generating fixed-length dense semantic vectors from text.
 */
public interface EmbeddingProvider {

    String providerName();

    String modelName();

    boolean isAvailable();

    float[] embed(String text);
}
