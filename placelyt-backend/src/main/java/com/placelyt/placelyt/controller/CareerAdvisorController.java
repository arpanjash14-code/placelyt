package com.placelyt.placelyt.controller;

import com.placelyt.placelyt.dto.CareerAdvisorChatRequest;
import com.placelyt.placelyt.dto.CareerAdvisorChatResponse;
import com.placelyt.placelyt.service.AuthenticatedUserService;
import com.placelyt.placelyt.service.RagCareerAdvisorService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/advisor")
public class CareerAdvisorController {

    private final RagCareerAdvisorService ragCareerAdvisorService;
    private final AuthenticatedUserService authenticatedUserService;

    public CareerAdvisorController(
            RagCareerAdvisorService ragCareerAdvisorService,
            AuthenticatedUserService authenticatedUserService) {
        this.ragCareerAdvisorService = ragCareerAdvisorService;
        this.authenticatedUserService = authenticatedUserService;
    }

    /**
     * Conversational RAG Career Advisor chat grounded in the student's live profile,
     * hybrid job matches, career paths, and semantic vector retrieval.
     */
    @PostMapping("/chat")
    public ResponseEntity<CareerAdvisorChatResponse> chat(
            @RequestBody CareerAdvisorChatRequest request) {
        Long userId = authenticatedUserService.getCurrentUserId();
        return ResponseEntity.ok(ragCareerAdvisorService.chat(userId, request));
    }

    /**
     * Returns tailored starter prompts based on the student's current top matches and career track.
     */
    @GetMapping("/starters")
    public ResponseEntity<List<String>> getStarters() {
        Long userId = authenticatedUserService.getCurrentUserId();
        return ResponseEntity.ok(ragCareerAdvisorService.getStarterPrompts(userId));
    }
}
