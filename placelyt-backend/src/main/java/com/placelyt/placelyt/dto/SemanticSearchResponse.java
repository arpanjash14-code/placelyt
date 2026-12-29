package com.placelyt.placelyt.dto;

import com.placelyt.placelyt.ai.vector.VectorSearchHit;
import com.placelyt.placelyt.entity.VectorEntityType;

import java.util.List;

/**
 * Response payload for semantic similarity search across indexed Placelyt entities.
 */
public record SemanticSearchResponse(
        String query,
        VectorEntityType entityType,
        String providerName,
        String modelName,
        int totalHits,
        List<VectorSearchHit> hits
) {
}
