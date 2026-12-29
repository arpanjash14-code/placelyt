package com.placelyt.placelyt.ai.vector;

import com.placelyt.placelyt.entity.VectorEntityType;

/**
 * Single ranked match returned by a vector similarity search.
 */
public record VectorSearchHit(
        VectorEntityType entityType,
        Long entityId,
        String title,
        double score,
        String modelName,
        String sourceSnippet
) {
}
