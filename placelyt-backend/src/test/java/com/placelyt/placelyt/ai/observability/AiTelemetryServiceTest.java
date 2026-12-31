package com.placelyt.placelyt.ai.observability;

import com.placelyt.placelyt.ai.AIProperties;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class AiTelemetryServiceTest {

    @Test
    void aggregatesCallsTokensCostLatencyAndCapsRecentRingBuffer() {
        AIProperties props = new AIProperties();
        props.setPromptCostPerMillionUsd(0.50);
        props.setCompletionCostPerMillionUsd(1.50);

        AiTelemetryService telemetry = new AiTelemetryService(props);

        telemetry.recordSuccess("openrouter", "llama-3", 200, 400, 0, 1000, 500);
        telemetry.recordSuccess("openrouter", "llama-3", 200, 800, 1, 2000, 1000);
        telemetry.recordFailure("openrouter", "llama-3", 503, 1200, 2, false, "HTTP_503");
        telemetry.recordFailure("openrouter", "llama-3", 0, 12000, 0, true, "TIMEOUT");

        AiTelemetryService.AiObservabilitySnapshot snap = telemetry.getSnapshot();

        assertEquals(4, snap.totalCalls());
        assertEquals(2, snap.successfulCalls());
        assertEquals(2, snap.failedCalls());
        assertEquals(1, snap.timeoutCalls());
        assertEquals(3, snap.totalRetries());
        assertEquals(3000, snap.totalPromptTokens());
        assertEquals(1500, snap.totalCompletionTokens());
        assertEquals(4500, snap.totalTokens());
        assertEquals(12000, snap.maxLatencyMs());
        assertEquals(3600.0, snap.averageLatencyMs());
        assertEquals(50.0, snap.successRatePercent());
        // (3000/1e6 * 0.50) + (1500/1e6 * 1.50) = 0.0015 + 0.00225 = 0.00375
        assertEquals(0.00375, snap.estimatedCostUsd(), 0.000001);
        assertEquals(4, snap.recentCalls().size());
        assertEquals("TIMEOUT", snap.recentCalls().get(0).errorType());

        // Verify ring buffer caps at 20 entries
        for (int i = 0; i < 25; i++) {
            telemetry.recordSuccess("openrouter", "llama-3", 200, 100, 0, 10, 10);
        }
        assertEquals(20, telemetry.getSnapshot().recentCalls().size());
    }
}
