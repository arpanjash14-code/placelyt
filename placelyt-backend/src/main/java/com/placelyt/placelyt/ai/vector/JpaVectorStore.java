package com.placelyt.placelyt.ai.vector;

import com.placelyt.placelyt.ai.embedding.EmbeddingResult;
import com.placelyt.placelyt.ai.embedding.EmbeddingService;
import com.placelyt.placelyt.ai.embedding.VectorMath;
import com.placelyt.placelyt.entity.VectorEmbedding;
import com.placelyt.placelyt.entity.VectorEntityType;
import com.placelyt.placelyt.repository.VectorEmbeddingRepository;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.*;

/**
 * MySQL/JPA-backed VectorStore using exact cosine-similarity search on L2-normalized vectors.
 *
 * Design highlights:
 * - Zero external infrastructure required at Placelyt's current scale (100% recall, sub-5ms scan).
 * - SHA-256 content-hash deduplication skips redundant re-embedding when text & model haven't changed.
 * - Dimension-safe comparison prevents runtime errors if the embedding model changes.
 */
@Component
public class JpaVectorStore implements VectorStore {

    private static final int SNIPPET_MAX_LEN = 220;

    private final VectorEmbeddingRepository repository;
    private final EmbeddingService embeddingService;

    public JpaVectorStore(
            VectorEmbeddingRepository repository,
            EmbeddingService embeddingService) {
        this.repository = repository;
        this.embeddingService = embeddingService;
    }

    @Override
    @Transactional
    public boolean upsert(
            VectorEntityType entityType,
            Long entityId,
            String title,
            String sourceText,
            String metadataJson) {

        if (entityType == null || entityId == null || sourceText == null || sourceText.isBlank()) {
            return false;
        }

        String normalizedText = sourceText.trim();
        String contentHash = VectorMath.sha256Hex(normalizedText);
        String activeModel = embeddingService.getActiveModelName();

        Optional<VectorEmbedding> existingOpt =
                repository.findByEntityTypeAndEntityId(entityType, entityId);

        if (existingOpt.isPresent()) {
            VectorEmbedding existing = existingOpt.get();
            if (contentHash.equals(existing.getContentHash())
                    && activeModel.equals(existing.getModelName())) {
                return false; // Unchanged text and same embedding model -> skip re-embedding
            }
        }

        EmbeddingResult result = embeddingService.embed(normalizedText);
        VectorEmbedding record = existingOpt.orElseGet(VectorEmbedding::new);
        record.setEntityType(entityType);
        record.setEntityId(entityId);
        record.setTitle(title != null && !title.isBlank() ? title.trim() : entityType + "#" + entityId);
        record.setSourceText(normalizedText);
        record.setContentHash(contentHash);
        record.setProviderName(result.providerName());
        record.setModelName(result.modelName());
        record.setDimensions(result.dimensions());
        record.setVectorData(VectorMath.serialize(result.vector()));
        record.setMetadataJson(metadataJson);
        record.setUpdatedAt(LocalDateTime.now());

        repository.save(record);
        return true;
    }

    @Override
    @Transactional
    public void delete(VectorEntityType entityType, Long entityId) {
        if (entityType != null && entityId != null) {
            repository.deleteByEntityTypeAndEntityId(entityType, entityId);
        }
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<VectorEmbedding> findByEntity(VectorEntityType entityType, Long entityId) {
        if (entityType == null || entityId == null) {
            return Optional.empty();
        }
        return repository.findByEntityTypeAndEntityId(entityType, entityId);
    }

    @Override
    @Transactional(readOnly = true)
    public List<VectorSearchHit> search(
            float[] queryVector,
            VectorEntityType entityType,
            int topK,
            double minScore) {

        if (queryVector == null || queryVector.length == 0 || topK <= 0) {
            return List.of();
        }

        float[] normalizedQuery = VectorMath.l2Normalize(queryVector);
        List<VectorEmbedding> candidates = entityType != null
                ? repository.findByEntityType(entityType)
                : repository.findAll();

        List<VectorSearchHit> hits = new ArrayList<>();
        for (VectorEmbedding record : candidates) {
            if (record.getDimensions() != normalizedQuery.length) {
                continue; // Dimension mismatch safety guard
            }

            float[] storedVector = VectorMath.deserialize(record.getVectorData());
            double score = VectorMath.cosineSimilarity(normalizedQuery, storedVector);
            if (score >= minScore) {
                hits.add(new VectorSearchHit(
                        record.getEntityType(),
                        record.getEntityId(),
                        record.getTitle(),
                        roundScore(score),
                        record.getModelName(),
                        buildSnippet(record.getSourceText())
                ));
            }
        }

        hits.sort(Comparator.comparingDouble(VectorSearchHit::score).reversed()
                .thenComparing(VectorSearchHit::entityId));

        if (hits.size() > topK) {
            return hits.subList(0, topK);
        }
        return hits;
    }

    @Override
    @Transactional(readOnly = true)
    public List<VectorSearchHit> searchByText(
            String queryText,
            VectorEntityType entityType,
            int topK,
            double minScore) {

        if (queryText == null || queryText.isBlank() || topK <= 0) {
            return List.of();
        }

        EmbeddingResult queryEmbedding = embeddingService.embed(queryText.trim());
        return search(queryEmbedding.vector(), entityType, topK, minScore);
    }

    @Override
    @Transactional(readOnly = true)
    public long countByEntityType(VectorEntityType entityType) {
        return entityType == null ? repository.count() : repository.countByEntityType(entityType);
    }

    @Override
    @Transactional(readOnly = true)
    public Map<VectorEntityType, Long> getIndexStats() {
        Map<VectorEntityType, Long> stats = new EnumMap<>(VectorEntityType.class);
        for (VectorEntityType type : VectorEntityType.values()) {
            stats.put(type, repository.countByEntityType(type));
        }
        return stats;
    }

    private double roundScore(double score) {
        return Math.round(score * 10000.0) / 10000.0;
    }

    private String buildSnippet(String text) {
        if (text == null) {
            return "";
        }
        String trimmed = text.trim();
        if (trimmed.length() <= SNIPPET_MAX_LEN) {
            return trimmed;
        }
        return trimmed.substring(0, SNIPPET_MAX_LEN - 3).trim() + "...";
    }
}
