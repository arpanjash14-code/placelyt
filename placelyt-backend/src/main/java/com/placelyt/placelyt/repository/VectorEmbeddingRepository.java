package com.placelyt.placelyt.repository;

import com.placelyt.placelyt.entity.VectorEmbedding;
import com.placelyt.placelyt.entity.VectorEntityType;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface VectorEmbeddingRepository extends JpaRepository<VectorEmbedding, Long> {

    Optional<VectorEmbedding> findByEntityTypeAndEntityId(
            VectorEntityType entityType,
            Long entityId
    );

    List<VectorEmbedding> findByEntityType(VectorEntityType entityType);

    long countByEntityType(VectorEntityType entityType);

    void deleteByEntityTypeAndEntityId(VectorEntityType entityType, Long entityId);
}
