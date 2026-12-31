package com.placelyt.placelyt.ai.observability;

import com.placelyt.placelyt.ai.AIProperties;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Deque;
import java.util.List;
import java.util.concurrent.atomic.AtomicLong;
import java.util.concurrent.atomic.LongAdder;

/**
 * Thread-safe AI Observability & Telemetry tracker.
 *
 * Tracks total AI calls, success/failure/retry/timeout counts, prompt & completion tokens,
 * estimated USD spend, average/max latency, and a bounded ring buffer of recent call summaries
 * (strictly metadata only — zero user prompts or PII).
 */
@Service
public class AiTelemetryService {

    public record AiCallSummary(
            String timestamp,
            String provider,
            String model,
            boolean success,
            int httpStatus,
            long latencyMs,
            int retryCount,
            long promptTokens,
            long completionTokens,
            String errorType
    ) {}

    public record AiObservabilitySnapshot(
            long totalCalls,
            long successfulCalls,
            long failedCalls,
            long timeoutCalls,
            long totalRetries,
            long totalPromptTokens,
            long totalCompletionTokens,
            long totalTokens,
            double estimatedCostUsd,
            double averageLatencyMs,
            long maxLatencyMs,
            double successRatePercent,
            List<AiCallSummary> recentCalls
    ) {}

    private static final int MAX_RECENT_CALLS = 20;

    private final AIProperties aiProperties;

    private final LongAdder totalCalls = new LongAdder();
    private final LongAdder successfulCalls = new LongAdder();
    private final LongAdder failedCalls = new LongAdder();
    private final LongAdder timeoutCalls = new LongAdder();
    private final LongAdder totalRetries = new LongAdder();
    private final LongAdder totalPromptTokens = new LongAdder();
    private final LongAdder totalCompletionTokens = new LongAdder();
    private final LongAdder totalLatencyMs = new LongAdder();
    private final AtomicLong maxLatencyMs = new AtomicLong(0);

    private final Deque<AiCallSummary> recentCalls = new ArrayDeque<>(MAX_RECENT_CALLS);

    public AiTelemetryService() {
        this(new AIProperties());
    }

    @Autowired
    public AiTelemetryService(AIProperties aiProperties) {
        this.aiProperties = aiProperties;
    }

    public void recordSuccess(
            String provider,
            String model,
            int httpStatus,
            long latencyMs,
            int retryCount,
            long promptTokens,
            long completionTokens
    ) {
        long safeLatency = Math.max(0, latencyMs);
        long safePrompt = Math.max(0, promptTokens);
        long safeCompletion = Math.max(0, completionTokens);
        int safeRetries = Math.max(0, retryCount);

        totalCalls.increment();
        successfulCalls.increment();
        totalRetries.add(safeRetries);
        totalPromptTokens.add(safePrompt);
        totalCompletionTokens.add(safeCompletion);
        totalLatencyMs.add(safeLatency);
        updateMaxLatency(safeLatency);

        appendRecent(new AiCallSummary(
                Instant.now().toString(),
                safeStr(provider),
                safeStr(model),
                true,
                httpStatus,
                safeLatency,
                safeRetries,
                safePrompt,
                safeCompletion,
                null
        ));
    }

    public void recordFailure(
            String provider,
            String model,
            int httpStatus,
            long latencyMs,
            int retryCount,
            boolean timedOut,
            String errorType
    ) {
        long safeLatency = Math.max(0, latencyMs);
        int safeRetries = Math.max(0, retryCount);

        totalCalls.increment();
        failedCalls.increment();
        if (timedOut) {
            timeoutCalls.increment();
        }
        totalRetries.add(safeRetries);
        totalLatencyMs.add(safeLatency);
        updateMaxLatency(safeLatency);

        appendRecent(new AiCallSummary(
                Instant.now().toString(),
                safeStr(provider),
                safeStr(model),
                false,
                httpStatus,
                safeLatency,
                safeRetries,
                0,
                0,
                safeStr(errorType)
        ));
    }

    public AiObservabilitySnapshot getSnapshot() {
        long calls = totalCalls.sum();
        long successes = successfulCalls.sum();
        long failures = failedCalls.sum();
        long timeouts = timeoutCalls.sum();
        long retries = totalRetries.sum();
        long promptTok = totalPromptTokens.sum();
        long completionTok = totalCompletionTokens.sum();
        long allTokens = promptTok + completionTok;
        long latencySum = totalLatencyMs.sum();

        double avgLatency = calls == 0 ? 0.0 : round2((double) latencySum / calls);
        double successRate = calls == 0 ? 100.0 : round2((successes * 100.0) / calls);

        double promptRate = aiProperties != null && aiProperties.getPromptCostPerMillionUsd() > 0
                ? aiProperties.getPromptCostPerMillionUsd() : 0.15;
        double completionRate = aiProperties != null && aiProperties.getCompletionCostPerMillionUsd() > 0
                ? aiProperties.getCompletionCostPerMillionUsd() : 0.60;

        double estimatedCost = ((promptTok / 1_000_000.0) * promptRate)
                + ((completionTok / 1_000_000.0) * completionRate);
        estimatedCost = Math.round(estimatedCost * 1_000_000.0) / 1_000_000.0;

        List<AiCallSummary> recentCopy;
        synchronized (recentCalls) {
            recentCopy = new ArrayList<>(recentCalls);
        }

        return new AiObservabilitySnapshot(
                calls,
                successes,
                failures,
                timeouts,
                retries,
                promptTok,
                completionTok,
                allTokens,
                estimatedCost,
                avgLatency,
                maxLatencyMs.get(),
                successRate,
                recentCopy
        );
    }

    public long estimateTokens(String text) {
        if (text == null || text.isBlank()) {
            return 0;
        }
        return Math.max(1L, (text.length() + 3L) / 4L);
    }

    public void reset() {
        totalCalls.reset();
        successfulCalls.reset();
        failedCalls.reset();
        timeoutCalls.reset();
        totalRetries.reset();
        totalPromptTokens.reset();
        totalCompletionTokens.reset();
        totalLatencyMs.reset();
        maxLatencyMs.set(0);
        synchronized (recentCalls) {
            recentCalls.clear();
        }
    }

    private void updateMaxLatency(long latencyMs) {
        maxLatencyMs.accumulateAndGet(latencyMs, Math::max);
    }

    private void appendRecent(AiCallSummary summary) {
        synchronized (recentCalls) {
            if (recentCalls.size() >= MAX_RECENT_CALLS) {
                recentCalls.pollLast();
            }
            recentCalls.addFirst(summary);
        }
    }

    private String safeStr(String s) {
        return s == null ? "" : s;
    }

    private double round2(double value) {
        return Math.round(value * 100.0) / 100.0;
    }
}
