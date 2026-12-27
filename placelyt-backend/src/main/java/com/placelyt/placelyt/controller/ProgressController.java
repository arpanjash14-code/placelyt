package com.placelyt.placelyt.controller;

import com.placelyt.placelyt.dto.ProgressSnapshotResponse;
import com.placelyt.placelyt.service.ProgressTrackingService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/progress")
@PreAuthorize("hasRole('STUDENT')")
public class ProgressController {

    private final ProgressTrackingService progressTrackingService;

    public ProgressController(ProgressTrackingService progressTrackingService) {
        this.progressTrackingService = progressTrackingService;
    }

    @GetMapping("/history")
    public ResponseEntity<List<ProgressSnapshotResponse>> getProgressHistory() {
        return ResponseEntity.ok(progressTrackingService.getProgressHistory());
    }

    @PostMapping("/snapshot")
    public ResponseEntity<ProgressSnapshotResponse> captureSnapshot() {
        return ResponseEntity.ok(progressTrackingService.captureTodaySnapshot());
    }
}