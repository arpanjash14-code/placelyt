package com.placelyt.placelyt.config;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.slf4j.MDC;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.UUID;
import java.util.regex.Pattern;

/**
 * Lightweight HTTP observability filter.
 *
 * Attaches a correlation ID (X-Request-Id) to both SLF4J MDC and response headers,
 * records response latency (X-Response-Time-Ms), and emits WARN logs for slow API calls (>= 1000ms).
 */
public class RequestObservabilityFilter extends OncePerRequestFilter {

    private static final Logger logger = LoggerFactory.getLogger(RequestObservabilityFilter.class);
    private static final long SLOW_REQUEST_THRESHOLD_MS = 1000L;
    private static final Pattern VALID_REQUEST_ID = Pattern.compile("^[A-Za-z0-9._-]{1,64}$");

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String path = request.getRequestURI();
        return path == null || !path.startsWith("/api/");
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {

        String incomingId = request.getHeader("X-Request-Id");
        String requestId = (incomingId != null && VALID_REQUEST_ID.matcher(incomingId.trim()).matches())
                ? incomingId.trim()
                : UUID.randomUUID().toString().substring(0, 12);

        long startNanos = System.nanoTime();
        MDC.put("requestId", requestId);
        response.setHeader("X-Request-Id", requestId);

        try {
            filterChain.doFilter(request, response);
        } finally {
            long durationMs = (System.nanoTime() - startNanos) / 1_000_000L;
            if (!response.isCommitted()) {
                response.setHeader("X-Response-Time-Ms", String.valueOf(durationMs));
            }
            if (durationMs >= SLOW_REQUEST_THRESHOLD_MS) {
                logger.warn(
                        "Slow API request [requestId={}]: {} {} -> status={} took {} ms",
                        requestId,
                        request.getMethod(),
                        request.getRequestURI(),
                        response.getStatus(),
                        durationMs
                );
            }
            MDC.remove("requestId");
        }
    }
}
