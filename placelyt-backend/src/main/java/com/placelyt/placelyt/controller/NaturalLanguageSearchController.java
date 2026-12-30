package com.placelyt.placelyt.controller;

import com.placelyt.placelyt.dto.NaturalLanguageJobSearchResponse;
import com.placelyt.placelyt.dto.NaturalLanguageSearchRequest;
import com.placelyt.placelyt.service.NaturalLanguageSearchService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/jobs/natural-search")
public class NaturalLanguageSearchController {

    private final NaturalLanguageSearchService naturalLanguageSearchService;

    public NaturalLanguageSearchController(
            NaturalLanguageSearchService naturalLanguageSearchService) {
        this.naturalLanguageSearchService = naturalLanguageSearchService;
    }

    @PostMapping
    public ResponseEntity<NaturalLanguageJobSearchResponse> searchPost(
            @RequestBody NaturalLanguageSearchRequest request) {
        String query = request != null ? request.getQuery() : null;
        Integer limit = request != null ? request.getLimit() : null;
        return ResponseEntity.ok(naturalLanguageSearchService.search(query, limit));
    }

    @GetMapping
    public ResponseEntity<NaturalLanguageJobSearchResponse> searchGet(
            @RequestParam("q") String query,
            @RequestParam(value = "limit", required = false) Integer limit) {
        return ResponseEntity.ok(naturalLanguageSearchService.search(query, limit));
    }
}
