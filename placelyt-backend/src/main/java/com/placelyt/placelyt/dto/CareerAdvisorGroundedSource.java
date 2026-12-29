package com.placelyt.placelyt.dto;

/**
 * A verified Placelyt entity (Job, Career Path, or Skill) retrieved during RAG
 * and surfaced as a clickable grounded citation in the Career Advisor UI.
 */
public record CareerAdvisorGroundedSource(
        String entityType,
        Long entityId,
        String title,
        String subtitle,
        double relevanceScore,
        String route
) {
}
