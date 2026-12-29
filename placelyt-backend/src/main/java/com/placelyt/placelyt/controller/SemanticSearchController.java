package com.placelyt.placelyt.controller;

import com.placelyt.placelyt.dto.SemanticIndexStatusResponse;
import com.placelyt.placelyt.dto.SemanticSearchResponse;
import com.placelyt.placelyt.entity.VectorEntityType;
import com.placelyt.placelyt.service.SemanticIndexService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/semantic")
public class SemanticSearchController {

    private final SemanticIndexService semanticIndexService;

    public SemanticSearchController(SemanticIndexService semanticIndexService) {
        this.semanticIndexService = semanticIndexService;
    }

    /**
     * Semantic similarity search across indexed Jobs, Skills, or Career Paths.
     * Example: GET /api/semantic/search?q=java+microservices+backend&type=JOB&topK=5
     */
    @GetMapping("/search")
    public ResponseEntity<SemanticSearchResponse> search(
            @RequestParam("q") String query,
            @RequestParam(value = "type", required = false) VectorEntityType entityType,
            @RequestParam(value = "topK", defaultValue = "5") int topK,
            @RequestParam(value = "minScore", defaultValue = "0.05") double minScore) {

        return ResponseEntity.ok(
                semanticIndexService.search(query, entityType, topK, minScore)
        );
    }

    /**
     * Returns vector index counts per entity type and active embedding provider/model.
     */
    @GetMapping("/status")
    public ResponseEntity<SemanticIndexStatusResponse> getStatus() {
        return ResponseEntity.ok(semanticIndexService.getStatus());
    }

    /**
     * Admin-only full or per-type vector index rebuild (skips unchanged hashes).
     */
    @PostMapping("/reindex")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<SemanticIndexStatusResponse> reindex(
            @RequestParam(value = "type", required = false) VectorEntityType entityType) {

        return ResponseEntity.ok(semanticIndexService.reindexType(entityType));
    }
}
