package com.placelyt.placelyt.config;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.Clock;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * Thread-safe, in-memory sliding-window API rate limiter.
 *
 * Classifies requests into four tiers (AUTH, AI, UPLOAD, GENERAL) with independent
 * per-principal / per-IP sliding windows and periodic stale-bucket cleanup.
 */
@Service
public class RateLimitingService {

    public enum RateLimitTier {
        AUTH,
        AI,
        UPLOAD,
        GENERAL
    }

    public record RateLimitDecision(
            boolean allowed,
            int limit,
            int remaining,
            long retryAfterSeconds,
            RateLimitTier tier
    ) {}

    private static final int CLEANUP_INTERVAL_REQUESTS = 500;

    private final RateLimitProperties properties;
    private final Clock clock;
    private final Map<String, Deque<Long>> requestLogs = new ConcurrentHashMap<>();
    private final AtomicInteger requestCounter = new AtomicInteger(0);

    @Autowired
    public RateLimitingService(RateLimitProperties properties) {
        this(properties, Clock.systemUTC());
    }

    public RateLimitingService(RateLimitProperties properties, Clock clock) {
        this.properties = properties;
        this.clock = clock;
    }

    public RateLimitTier resolveTier(String method, String path) {
        if (path == null) {
            return RateLimitTier.GENERAL;
        }
        String normalizedPath = path.toLowerCase(Locale.ROOT);
        String normalizedMethod = method == null ? "" : method.toUpperCase(Locale.ROOT);

        if (normalizedPath.startsWith("/api/auth/")
                || ("POST".equals(normalizedMethod) && ("/api/users".equals(normalizedPath)
                || "/api/recruiters/register".equals(normalizedPath)))) {
            return RateLimitTier.AUTH;
        }

        if (normalizedPath.startsWith("/api/advisor")
                || normalizedPath.startsWith("/api/resume")
                || normalizedPath.startsWith("/api/career-ai")
                || normalizedPath.startsWith("/api/semantic")
                || normalizedPath.startsWith("/api/jobs/natural-search")
                || normalizedPath.startsWith("/api/skills/intelligence")
                || normalizedPath.startsWith("/api/skills/me/intelligence")) {
            return RateLimitTier.AI;
        }

        if (normalizedPath.startsWith("/api/documents")
                && ("POST".equals(normalizedMethod) || "PUT".equals(normalizedMethod))) {
            return RateLimitTier.UPLOAD;
        }

        return RateLimitTier.GENERAL;
    }

    public int getLimitForTier(RateLimitTier tier) {
        return switch (tier) {
            case AUTH -> Math.max(1, properties.getAuthMaxRequests());
            case AI -> Math.max(1, properties.getAiMaxRequests());
            case UPLOAD -> Math.max(1, properties.getUploadMaxRequests());
            case GENERAL -> Math.max(1, properties.getGeneralMaxRequests());
        };
    }

    public RateLimitDecision checkAndConsume(String clientKey, RateLimitTier tier) {
        int limit = getLimitForTier(tier);
        if (!properties.isEnabled()) {
            return new RateLimitDecision(true, limit, limit, 0, tier);
        }

        long windowMs = Math.max(1, properties.getWindowSeconds()) * 1000L;
        long now = clock.millis();
        long windowStart = now - windowMs;

        String bucketKey = tier.name() + ":" + clientKey;
        Deque<Long> timestamps = requestLogs.computeIfAbsent(bucketKey, k -> new ArrayDeque<>());

        RateLimitDecision decision;
        synchronized (timestamps) {
            while (!timestamps.isEmpty() && timestamps.peekFirst() <= windowStart) {
                timestamps.pollFirst();
            }

            if (timestamps.size() >= limit) {
                long oldest = timestamps.peekFirst();
                long retryAfterMs = Math.max(1000L, (oldest + windowMs) - now);
                long retryAfterSeconds = (retryAfterMs + 999L) / 1000L;
                decision = new RateLimitDecision(false, limit, 0, retryAfterSeconds, tier);
            } else {
                timestamps.addLast(now);
                int remaining = Math.max(0, limit - timestamps.size());
                decision = new RateLimitDecision(true, limit, remaining, 0, tier);
            }
        }

        if (requestCounter.incrementAndGet() % CLEANUP_INTERVAL_REQUESTS == 0) {
            evictStaleBuckets(windowStart);
        }

        return decision;
    }

    public void clearAll() {
        requestLogs.clear();
    }

    private void evictStaleBuckets(long windowStart) {
        requestLogs.entrySet().removeIf(entry -> {
            Deque<Long> deque = entry.getValue();
            synchronized (deque) {
                while (!deque.isEmpty() && deque.peekFirst() <= windowStart) {
                    deque.pollFirst();
                }
                return deque.isEmpty();
            }
        });
    }
}
