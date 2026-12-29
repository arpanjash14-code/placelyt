package com.placelyt.placelyt.ai.vector;

import com.placelyt.placelyt.entity.VectorEmbedding;
import com.placelyt.placelyt.entity.VectorEntityType;

import java.util.List;
import java.util.Map;
import java.util.Optional;

/**
 * Pluggable vector store contract for storing and querying dense semantic embeddings.
 * Allows swapping JpaVectorStore for pgvector, Qdrant, or Pinecone without changing callers.
 */
public interface VectorStore {

    /**
     * Embeds and stores (or updates) a record if its content hash or active model changed.
     *
     * @return true if the record was newly embedded/updated, false if skipped as unchanged.
     */
    boolean upsert(
            VectorEntityType entityType,
            Long entityId,
            String title,
            String sourceText,
            String metadataJson
    );

    void delete(VectorEntityType entityType, Long entityId);

    Optional<VectorEmbedding> findByEntity(VectorEntityType entityType, Long entityId);

    /**
     * Runs exact/ANN cosine similarity search using a precomputed query vector.
     */
    List<VectorSearchHit> search(
            float[] queryVector,
            VectorEntityType entityType,
            int topK,
            double minScore
    );

    /**
     * Embeds the query text and runs similarity search against stored vectors.
     */
    List<VectorSearchHit> searchByText(
            String queryText,
            VectorEntityType entityType,
            int topK,
            double minScore
    );

    long countByEntityType(VectorEntityType entityType);

    Map<VectorEntityType, Long> getIndexStats();
}
