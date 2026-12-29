package com.placelyt.placelyt.matching;

import java.util.List;

/**
 * Result of fusing deterministic rule-based fit with semantic vector similarity.
 */
public record HybridMatchResult(
        double hybridScore,
        double ruleScore,
        double semanticScore,
        String matchingStrategy,
        List<String> matchHighlights
) {
}
