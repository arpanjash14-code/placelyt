package com.placelyt.placelyt.dto;

import java.util.List;

/**
 * Single milestone in the Current -> Next -> Then -> Target deep career roadmap.
 */
public record CareerRoadmapStage(
        String stage,
        String title,
        String focus,
        List<String> skills
) {
}
