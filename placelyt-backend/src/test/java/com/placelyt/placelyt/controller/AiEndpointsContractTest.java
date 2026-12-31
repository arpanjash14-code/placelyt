package com.placelyt.placelyt.controller;

import com.placelyt.placelyt.config.JwtAuthenticationFilter;
import com.placelyt.placelyt.config.RateLimitingFilter;
import com.placelyt.placelyt.dto.*;
import com.placelyt.placelyt.exception.GlobalExceptionHandler;
import com.placelyt.placelyt.service.AuthenticatedUserService;
import com.placelyt.placelyt.service.NaturalLanguageSearchService;
import com.placelyt.placelyt.service.RagCareerAdvisorService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;

import static org.hamcrest.Matchers.not;
import static org.hamcrest.Matchers.containsString;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(controllers = {CareerAdvisorController.class, NaturalLanguageSearchController.class})
@AutoConfigureMockMvc(addFilters = false)
@Import(GlobalExceptionHandler.class)
class AiEndpointsContractTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private RagCareerAdvisorService ragCareerAdvisorService;

    @MockitoBean
    private AuthenticatedUserService authenticatedUserService;

    @MockitoBean
    private NaturalLanguageSearchService naturalLanguageSearchService;

    @MockitoBean
    private JwtAuthenticationFilter jwtAuthenticationFilter;

    @MockitoBean
    private RateLimitingFilter rateLimitingFilter;

    @Test
    void careerAdvisorChatReturnsExpectedJsonContract() throws Exception {
        when(authenticatedUserService.getCurrentUserId()).thenReturn(7L);
        CareerAdvisorChatResponse mockRes = new CareerAdvisorChatResponse(
                "Focus on Docker and Spring Boot for Backend roles.",
                RagCareerAdvisorService.MODE_RAG_LLM,
                List.of(new CareerAdvisorGroundedSource("JOB", 10L, "Backend Engineer — NovaStack", "85% match", 85.0, "/jobs/10")),
                List.of(new CareerRoadmapStage("CURRENT", "Core Java", "Solidify fundamentals", List.of("Java"))),
                List.of("How do I learn Docker?")
        );
        when(ragCareerAdvisorService.chat(eq(7L), any(CareerAdvisorChatRequest.class))).thenReturn(mockRes);

        mockMvc.perform(post("/api/advisor/chat")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"message\":\"What should I learn next?\",\"history\":[]}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.responseMode").value("RAG_LLM"))
                .andExpect(jsonPath("$.answer").value("Focus on Docker and Spring Boot for Backend roles."))
                .andExpect(jsonPath("$.groundedSources[0].route").value("/jobs/10"))
                .andExpect(jsonPath("$.roadmapStages[0].stage").value("CURRENT"))
                .andExpect(jsonPath("$.suggestedFollowUps[0]").value("How do I learn Docker?"));
    }

    @Test
    void careerAdvisorRejectsBlankMessageWith400() throws Exception {
        when(authenticatedUserService.getCurrentUserId()).thenReturn(7L);
        when(ragCareerAdvisorService.chat(eq(7L), any(CareerAdvisorChatRequest.class)))
                .thenThrow(new IllegalArgumentException("Question message must not be empty"));

        mockMvc.perform(post("/api/advisor/chat")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"message\":\"   \"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("Question message must not be empty"));
    }

    @Test
    void naturalLanguageSearchGetReturnsStructuredContract() throws Exception {
        ParsedJobSearchFilters parsed = new ParsedJobSearchFilters();
        parsed.setLocation("Bangalore");
        parsed.setSkills(List.of("Java", "Spring Boot"));

        NaturalLanguageJobSearchResponse mockRes = new NaturalLanguageJobSearchResponse(
                "remote Java Spring Boot internships in Bangalore",
                parsed,
                1,
                false,
                "Matched 1 open role",
                List.of()
        );
        when(naturalLanguageSearchService.search(eq("remote Java Spring Boot internships in Bangalore"), isNull()))
                .thenReturn(mockRes);

        mockMvc.perform(get("/api/jobs/natural-search")
                        .param("q", "remote Java Spring Boot internships in Bangalore"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.originalQuery").value("remote Java Spring Boot internships in Bangalore"))
                .andExpect(jsonPath("$.parsedFilters.location").value("Bangalore"))
                .andExpect(jsonPath("$.parsedFilters.skills[0]").value("Java"))
                .andExpect(jsonPath("$.totalMatches").value(1))
                .andExpect(jsonPath("$.relaxedMatch").value(false));
    }

    @Test
    void globalExceptionHandlerHidesInternalStackTracesOnUnexpected500() throws Exception {
        when(naturalLanguageSearchService.search(anyString(), any()))
                .thenThrow(new RuntimeException("Sensitive SQL detail: SELECT * FROM users"));

        mockMvc.perform(get("/api/jobs/natural-search").param("q", "java"))
                .andExpect(status().isInternalServerError())
                .andExpect(jsonPath("$.error").value("An unexpected error occurred. Please try again later."))
                .andExpect(content().string(not(containsString("SELECT * FROM users"))));
    }
}
