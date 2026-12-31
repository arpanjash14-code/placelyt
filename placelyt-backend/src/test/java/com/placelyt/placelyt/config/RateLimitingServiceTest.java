package com.placelyt.placelyt.config;

import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;

import static org.junit.jupiter.api.Assertions.*;

class RateLimitingServiceTest {

    private static class MutableClock extends Clock {
        private Instant current;

        MutableClock(Instant start) {
            this.current = start;
        }

        void advanceSeconds(long seconds) {
            this.current = this.current.plusSeconds(seconds);
        }

        @Override
        public ZoneId getZone() {
            return ZoneOffset.UTC;
        }

        @Override
        public Clock withZone(ZoneId zone) {
            return this;
        }

        @Override
        public Instant instant() {
            return current;
        }
    }

    @Test
    void resolvesTiersAccuratelyAcrossEndpoints() {
        RateLimitProperties props = new RateLimitProperties();
        RateLimitingService service = new RateLimitingService(props);

        assertEquals(RateLimitingService.RateLimitTier.AUTH, service.resolveTier("POST", "/api/auth/login"));
        assertEquals(RateLimitingService.RateLimitTier.AUTH, service.resolveTier("POST", "/api/users"));
        assertEquals(RateLimitingService.RateLimitTier.AUTH, service.resolveTier("POST", "/api/recruiters/register"));

        assertEquals(RateLimitingService.RateLimitTier.AI, service.resolveTier("POST", "/api/advisor/chat"));
        assertEquals(RateLimitingService.RateLimitTier.AI, service.resolveTier("POST", "/api/resume/analyze"));
        assertEquals(RateLimitingService.RateLimitTier.AI, service.resolveTier("GET", "/api/jobs/natural-search"));
        assertEquals(RateLimitingService.RateLimitTier.AI, service.resolveTier("POST", "/api/semantic/search"));

        assertEquals(RateLimitingService.RateLimitTier.UPLOAD, service.resolveTier("POST", "/api/documents/upload"));
        assertEquals(RateLimitingService.RateLimitTier.GENERAL, service.resolveTier("GET", "/api/documents/me"));
        assertEquals(RateLimitingService.RateLimitTier.GENERAL, service.resolveTier("GET", "/api/jobs"));
    }

    @Test
    void enforcesSlidingWindowAndResetsAfterExpiry() {
        RateLimitProperties props = new RateLimitProperties();
        props.setEnabled(true);
        props.setWindowSeconds(60);
        props.setAiMaxRequests(3);

        MutableClock clock = new MutableClock(Instant.parse("2026-12-31T10:00:00Z"));
        RateLimitingService service = new RateLimitingService(props, clock);

        RateLimitingService.RateLimitDecision d1 = service.checkAndConsume("user:a@test.com", RateLimitingService.RateLimitTier.AI);
        RateLimitingService.RateLimitDecision d2 = service.checkAndConsume("user:a@test.com", RateLimitingService.RateLimitTier.AI);
        RateLimitingService.RateLimitDecision d3 = service.checkAndConsume("user:a@test.com", RateLimitingService.RateLimitTier.AI);
        RateLimitingService.RateLimitDecision d4 = service.checkAndConsume("user:a@test.com", RateLimitingService.RateLimitTier.AI);

        assertTrue(d1.allowed());
        assertEquals(2, d1.remaining());
        assertTrue(d2.allowed());
        assertTrue(d3.allowed());
        assertEquals(0, d3.remaining());

        assertFalse(d4.allowed());
        assertEquals(0, d4.remaining());
        assertTrue(d4.retryAfterSeconds() >= 1);

        // Different user is completely isolated
        RateLimitingService.RateLimitDecision otherUser =
                service.checkAndConsume("user:b@test.com", RateLimitingService.RateLimitTier.AI);
        assertTrue(otherUser.allowed());

        // Advance past window -> requests allowed again
        clock.advanceSeconds(61);
        RateLimitingService.RateLimitDecision afterReset =
                service.checkAndConsume("user:a@test.com", RateLimitingService.RateLimitTier.AI);
        assertTrue(afterReset.allowed());
        assertEquals(2, afterReset.remaining());
    }

    @Test
    void bypassesLimitsWhenDisabled() {
        RateLimitProperties props = new RateLimitProperties();
        props.setEnabled(false);
        props.setAuthMaxRequests(1);

        RateLimitingService service = new RateLimitingService(props);
        assertTrue(service.checkAndConsume("ip:127.0.0.1", RateLimitingService.RateLimitTier.AUTH).allowed());
        assertTrue(service.checkAndConsume("ip:127.0.0.1", RateLimitingService.RateLimitTier.AUTH).allowed());
    }
}
