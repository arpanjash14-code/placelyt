package com.placelyt.placelyt.controller;

import com.placelyt.placelyt.ai.AIProperties;
import com.placelyt.placelyt.ai.observability.AiTelemetryService;
import com.placelyt.placelyt.config.JwtAuthenticationFilter;
import com.placelyt.placelyt.config.RateLimitingFilter;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authorization.AuthorizationDeniedException;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.util.List;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(controllers = {HealthController.class, ObservabilityController.class})
@AutoConfigureMockMvc(addFilters = false)
@Import({
        ObservabilityAndHealthContractTest.MethodSecurityTestConfiguration.class,
        ObservabilityAndHealthContractTest.TestAuthExceptionHandler.class
})
class ObservabilityAndHealthContractTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private AIProperties aiProperties;

    @MockitoBean
    private AiTelemetryService aiTelemetryService;

    @MockitoBean
    private JwtAuthenticationFilter jwtAuthenticationFilter;

    @MockitoBean
    private RateLimitingFilter rateLimitingFilter;

    @TestConfiguration
    @EnableMethodSecurity
    static class MethodSecurityTestConfiguration {
    }

    @RestControllerAdvice
    static class TestAuthExceptionHandler {
        @ExceptionHandler(AuthorizationDeniedException.class)
        public ResponseEntity<Void> handleDenied(AuthorizationDeniedException ex) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }
    }

    @Test
    void healthEndpointReturnsRunningText() throws Exception {
        mockMvc.perform(get("/api/health"))
                .andExpect(status().isOk())
                .andExpect(content().string("Placelyt backend is running!"));
    }

    @Test
    void healthDetailsReturnsStructuredStatusJson() throws Exception {
        when(aiProperties.isEnabled()).thenReturn(true);
        when(aiProperties.getProvider()).thenReturn("openrouter");

        mockMvc.perform(get("/api/health/details"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"))
                .andExpect(jsonPath("$.service").value("placelyt-backend"))
                .andExpect(jsonPath("$.aiEnabled").value(true))
                .andExpect(jsonPath("$.aiProvider").value("openrouter"));
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void adminCanReadAiObservabilityMetrics() throws Exception {
        AiTelemetryService.AiObservabilitySnapshot snapshot =
                new AiTelemetryService.AiObservabilitySnapshot(
                        10, 9, 1, 0, 2, 5000, 2000, 7000, 0.00195, 450.5, 1100, 90.0, List.of()
                );
        when(aiTelemetryService.getSnapshot()).thenReturn(snapshot);

        mockMvc.perform(get("/api/admin/observability/ai"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalCalls").value(10))
                .andExpect(jsonPath("$.successfulCalls").value(9))
                .andExpect(jsonPath("$.totalTokens").value(7000))
                .andExpect(jsonPath("$.successRatePercent").value(90.0));
    }

    @Test
    @WithMockUser(roles = "STUDENT")
    void studentCannotReadAdminAiObservabilityMetrics() throws Exception {
        mockMvc.perform(get("/api/admin/observability/ai"))
                .andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(roles = "RECRUITER")
    void recruiterCannotReadAdminAiObservabilityMetrics() throws Exception {
        mockMvc.perform(get("/api/admin/observability/ai"))
                .andExpect(status().isForbidden());
    }
}
