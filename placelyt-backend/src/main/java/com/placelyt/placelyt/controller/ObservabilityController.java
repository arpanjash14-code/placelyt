package com.placelyt.placelyt.controller;

import com.placelyt.placelyt.ai.observability.AiTelemetryService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Admin-only observability endpoints for monitoring AI latency, retries, token usage, and spend.
 */
@RestController
@RequestMapping("/api/admin/observability")
public class ObservabilityController {

    private final AiTelemetryService aiTelemetryService;

    public ObservabilityController(AiTelemetryService aiTelemetryService) {
        this.aiTelemetryService = aiTelemetryService;
    }

    @GetMapping("/ai")
    @PreAuthorize("hasRole('ADMIN')")
    public AiTelemetryService.AiObservabilitySnapshot getAiMetrics() {
        return aiTelemetryService.getSnapshot();
    }
}
