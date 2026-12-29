package com.placelyt.placelyt.dto;

import java.util.List;

/**
 * Grounded response returned by the RAG Career Advisor.
 */
public record CareerAdvisorChatResponse(
        String answer,
        String responseMode,
        List<CareerAdvisorGroundedSource> groundedSources,
        List<CareerRoadmapStage> roadmapStages,
        List<String> suggestedFollowUps
) {
}
