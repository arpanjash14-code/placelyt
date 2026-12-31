package com.placelyt.placelyt.controller;

import com.placelyt.placelyt.ai.AIProperties;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Duration;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

@RestController
public class HealthController {

    private final Instant startedAt = Instant.now();
    private final AIProperties aiProperties;

    public HealthController(AIProperties aiProperties) {
        this.aiProperties = aiProperties;
    }

    @GetMapping("/api/health")
    public String health() {
        return "Placelyt backend is running!";
    }

    @GetMapping("/api/health/details")
    public Map<String, Object> healthDetails() {
        Map<String, Object> status = new LinkedHashMap<>();
        status.put("status", "UP");
        status.put("service", "placelyt-backend");
        status.put("uptimeSeconds", Duration.between(startedAt, Instant.now()).getSeconds());
        status.put("aiEnabled", aiProperties.isEnabled());
        status.put("aiProvider", aiProperties.getProvider() != null ? aiProperties.getProvider() : "unknown");
        return status;
    }
}
