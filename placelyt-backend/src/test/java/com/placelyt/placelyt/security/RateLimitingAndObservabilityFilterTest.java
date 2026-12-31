package com.placelyt.placelyt.security;

import com.placelyt.placelyt.config.RateLimitProperties;
import com.placelyt.placelyt.config.RateLimitingFilter;
import com.placelyt.placelyt.config.RateLimitingService;
import com.placelyt.placelyt.config.RequestObservabilityFilter;
import jakarta.servlet.FilterChain;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.slf4j.MDC;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;

import java.util.List;
import java.util.concurrent.atomic.AtomicReference;

import static org.junit.jupiter.api.Assertions.*;

class RateLimitingAndObservabilityFilterTest {

    @AfterEach
    void cleanup() {
        SecurityContextHolder.clearContext();
        MDC.clear();
    }

    @Test
    void observabilityFilterPropagatesValidRequestIdSetsTimingAndClearsMdc() throws Exception {
        RequestObservabilityFilter filter = new RequestObservabilityFilter();

        MockHttpServletRequest req = new MockHttpServletRequest("GET", "/api/jobs");
        req.addHeader("X-Request-Id", "req-test-12345");
        MockHttpServletResponse res = new MockHttpServletResponse();

        AtomicReference<String> mdcInsideChain = new AtomicReference<>();
        FilterChain chain = (request, response) -> mdcInsideChain.set(MDC.get("requestId"));

        filter.doFilter(req, res, chain);

        assertEquals("req-test-12345", res.getHeader("X-Request-Id"));
        assertEquals("req-test-12345", mdcInsideChain.get());
        assertNotNull(res.getHeader("X-Response-Time-Ms"));
        assertNull(MDC.get("requestId"));
    }

    @Test
    void observabilityFilterReplacesInvalidRequestIdHeader() throws Exception {
        RequestObservabilityFilter filter = new RequestObservabilityFilter();

        MockHttpServletRequest req = new MockHttpServletRequest("GET", "/api/jobs");
        req.addHeader("X-Request-Id", "<script>alert(1)</script>");
        MockHttpServletResponse res = new MockHttpServletResponse();

        filter.doFilter(req, res, (request, response) -> {});

        String assignedId = res.getHeader("X-Request-Id");
        assertNotNull(assignedId);
        assertFalse(assignedId.contains("<script>"));
        assertEquals(12, assignedId.length());
    }

    @Test
    void rateLimitingFilterBlocksWith429AndRetryAfterWhenQuotaExceeded() throws Exception {
        RateLimitProperties props = new RateLimitProperties();
        props.setEnabled(true);
        props.setWindowSeconds(60);
        props.setAiMaxRequests(2);

        RateLimitingService service = new RateLimitingService(props);
        RateLimitingFilter filter = new RateLimitingFilter(service);

        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken("student@placelyt.dev", null, List.of())
        );

        for (int i = 0; i < 2; i++) {
            MockHttpServletRequest req = new MockHttpServletRequest("POST", "/api/advisor/chat");
            MockHttpServletResponse res = new MockHttpServletResponse();
            filter.doFilter(req, res, (request, response) -> res.setStatus(200));
            assertEquals(200, res.getStatus());
            assertEquals("2", res.getHeader("X-RateLimit-Limit"));
        }

        // 3rd call must be rejected with 429
        MockHttpServletRequest blockedReq = new MockHttpServletRequest("POST", "/api/advisor/chat");
        MockHttpServletResponse blockedRes = new MockHttpServletResponse();
        filter.doFilter(blockedReq, blockedRes, (request, response) -> fail("Chain should not execute on 429"));

        assertEquals(429, blockedRes.getStatus());
        assertNotNull(blockedRes.getHeader("Retry-After"));
        assertEquals("0", blockedRes.getHeader("X-RateLimit-Remaining"));
        assertTrue(blockedRes.getContentAsString().contains("Too many requests"));
    }

    @Test
    void rateLimitingFilterSkipsHealthAndCorsPreflightRequests() throws Exception {
        RateLimitProperties props = new RateLimitProperties();
        props.setEnabled(true);
        props.setGeneralMaxRequests(1);

        RateLimitingFilter filter = new RateLimitingFilter(new RateLimitingService(props));

        MockHttpServletRequest healthReq = new MockHttpServletRequest("GET", "/api/health");
        MockHttpServletResponse healthRes = new MockHttpServletResponse();
        filter.doFilter(healthReq, healthRes, (request, response) -> healthRes.setStatus(200));
        assertEquals(200, healthRes.getStatus());
        assertNull(healthRes.getHeader("X-RateLimit-Limit"));

        MockHttpServletRequest optionsReq = new MockHttpServletRequest("OPTIONS", "/api/jobs");
        MockHttpServletResponse optionsRes = new MockHttpServletResponse();
        filter.doFilter(optionsReq, optionsRes, (request, response) -> optionsRes.setStatus(200));
        assertEquals(200, optionsRes.getStatus());
        assertNull(optionsRes.getHeader("X-RateLimit-Limit"));
    }
}
