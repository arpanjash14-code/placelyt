package com.placelyt.placelyt.dto;

import com.placelyt.placelyt.entity.VectorEntityType;

import java.util.Map;

/**
 * Summary of vector store indexing coverage and active embedding model configuration.
 */
public record SemanticIndexStatusResponse(
        String providerName,
        String modelName,
        int indexedInLastRun,
        int skippedUnchangedInLastRun,
        long totalVectors,
        Map<VectorEntityType, Long> countsByType
) {
}
