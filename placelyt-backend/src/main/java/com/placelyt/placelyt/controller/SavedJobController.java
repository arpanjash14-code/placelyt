package com.placelyt.placelyt.controller;

import com.placelyt.placelyt.dto.SavedJobResponse;
import com.placelyt.placelyt.service.SavedJobService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/saved-jobs")
@PreAuthorize("hasRole('STUDENT')")
public class SavedJobController {

    private final SavedJobService savedJobService;

    public SavedJobController(SavedJobService savedJobService) {
        this.savedJobService = savedJobService;
    }

    @GetMapping
    public ResponseEntity<List<SavedJobResponse>> getSavedJobs() {
        return ResponseEntity.ok(savedJobService.getSavedJobs());
    }

    @PostMapping("/{jobId}")
    public ResponseEntity<SavedJobResponse> saveJob(@PathVariable Long jobId) {
        return ResponseEntity.ok(savedJobService.saveJob(jobId));
    }

    @DeleteMapping("/{jobId}")
    public ResponseEntity<Void> unsaveJob(@PathVariable Long jobId) {
        savedJobService.unsaveJob(jobId);
        return ResponseEntity.noContent().build();
    }
}