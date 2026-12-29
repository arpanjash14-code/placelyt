package com.placelyt.placelyt.matching;

import com.placelyt.placelyt.ai.embedding.EmbeddingResult;
import com.placelyt.placelyt.ai.embedding.EmbeddingService;
import com.placelyt.placelyt.ai.embedding.VectorMath;
import com.placelyt.placelyt.dto.RelatedSkillMatch;
import com.placelyt.placelyt.entity.Job;
import com.placelyt.placelyt.entity.JobRequiredSkill;
import com.placelyt.placelyt.entity.Preference;
import com.placelyt.placelyt.entity.StudentProfile;
import com.placelyt.placelyt.entity.UserSkill;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import java.util.*;
import java.util.stream.Collectors;

/**
 * Hybrid AI Job Matching Engine (Phase 9.3).
 *
 * Implements a 2-stage "Gate -> Fuse" architecture:
 * - Stage 1 (Hard Gate): Eligibility is strictly enforced upstream by JobMatchingEngine.isEligible().
 * - Stage 2 (Score Fusion): Combines deterministic ruleScore (75%) with semantic vector cosine
 *   similarity (25%) while generating transparent, human-readable match highlights.
 * - Deterministic Fallback: If embedding computation fails, falls back cleanly to ruleScore only.
 */
@Component
public class HybridJobMatchingEngine {

    private static final Logger logger = LoggerFactory.getLogger(HybridJobMatchingEngine.class);

    public static final double RULE_WEIGHT = 0.75;
    public static final double SEMANTIC_WEIGHT = 0.25;
    public static final String STRATEGY_HYBRID = "HYBRID";
    public static final String STRATEGY_DETERMINISTIC = "DETERMINISTIC_ONLY";

    private final EmbeddingService embeddingService;
    private final SkillTaxonomyService skillTaxonomyService;

    public HybridJobMatchingEngine(
            EmbeddingService embeddingService,
            SkillTaxonomyService skillTaxonomyService) {
        this.embeddingService = embeddingService;
        this.skillTaxonomyService = skillTaxonomyService;
    }

    /**
     * Embeds the student's profile, preferences, and canonical skill stack once per request
     * so multiple eligible jobs can be scored against it efficiently.
     */
    public float[] embedStudentProfile(
            StudentProfile student,
            Preference preference,
            List<UserSkill> userSkills) {
        try {
            String profileText = buildStudentSemanticProfile(student, preference, userSkills);
            if (profileText.isBlank()) {
                return new float[0];
            }
            EmbeddingResult result = embeddingService.embed(profileText);
            return result.vector();
        } catch (Exception ex) {
            logger.warn("Failed to embed student profile for hybrid matching: {}", ex.getMessage());
            return new float[0];
        }
    }

    /**
     * Fuses a precomputed deterministic ruleScore with semantic similarity for an eligible job.
     */
    public HybridMatchResult fuseScore(
            double ruleScore,
            float[] studentVector,
            StudentProfile student,
            Preference preference,
            List<UserSkill> userSkills,
            Job job,
            List<String> matchedSkills,
            List<RelatedSkillMatch> relatedMatchedSkills,
            List<String> missingSkills) {

        double clampedRule = clampScore(ruleScore);

        if (studentVector == null || studentVector.length == 0 || job == null) {
            List<String> highlights = buildHighlights(
                    clampedRule, 0.0, false, userSkills, matchedSkills, relatedMatchedSkills, missingSkills
            );
            return new HybridMatchResult(
                    round1(clampedRule),
                    round1(clampedRule),
                    0.0,
                    STRATEGY_DETERMINISTIC,
                    highlights
            );
        }

        try {
            String jobText = buildJobSemanticText(job);
            if (jobText.isBlank()) {
                List<String> highlights = buildHighlights(
                        clampedRule, 0.0, false, userSkills, matchedSkills, relatedMatchedSkills, missingSkills
                );
                return new HybridMatchResult(
                        round1(clampedRule),
                        round1(clampedRule),
                        0.0,
                        STRATEGY_DETERMINISTIC,
                        highlights
                );
            }

            float[] jobVector = embeddingService.embed(jobText).vector();
            double cosine = VectorMath.cosineSimilarity(studentVector, jobVector);
            double semanticScore = clampScore(Math.max(0.0, cosine) * 100.0);
            double hybridScore = clampScore(
                    (RULE_WEIGHT * clampedRule) + (SEMANTIC_WEIGHT * semanticScore)
            );

            List<String> highlights = buildHighlights(
                    clampedRule,
                    semanticScore,
                    true,
                    userSkills,
                    matchedSkills,
                    relatedMatchedSkills,
                    missingSkills
            );

            return new HybridMatchResult(
                    round1(hybridScore),
                    round1(clampedRule),
                    round1(semanticScore),
                    STRATEGY_HYBRID,
                    highlights
            );
        } catch (Exception ex) {
            logger.warn("Hybrid semantic scoring failed for job {}: {}", job.getId(), ex.getMessage());
            List<String> highlights = buildHighlights(
                    clampedRule, 0.0, false, userSkills, matchedSkills, relatedMatchedSkills, missingSkills
            );
            return new HybridMatchResult(
                    round1(clampedRule),
                    round1(clampedRule),
                    0.0,
                    STRATEGY_DETERMINISTIC,
                    highlights
            );
        }
    }

    public String buildStudentSemanticProfile(
            StudentProfile student,
            Preference preference,
            List<UserSkill> userSkills) {

        StringBuilder sb = new StringBuilder();
        if (student != null) {
            if (student.getDegree() != null && !student.getDegree().isBlank()) {
                sb.append("Degree: ").append(student.getDegree().trim()).append(". ");
            }
            if (student.getBranch() != null && !student.getBranch().isBlank()) {
                sb.append("Branch: ").append(student.getBranch().trim()).append(". ");
            }
            if (student.getLocation() != null && !student.getLocation().isBlank()) {
                sb.append("Location: ").append(student.getLocation().trim()).append(". ");
            }
        }

        if (preference != null) {
            if (preference.getPreferredRole() != null && !preference.getPreferredRole().isBlank()) {
                sb.append("Target Role: ").append(preference.getPreferredRole().trim()).append(". ");
            }
            if (preference.getEmploymentType() != null && !preference.getEmploymentType().isBlank()) {
                sb.append("Employment Type: ").append(preference.getEmploymentType().trim()).append(". ");
            }
            if (preference.getWorkMode() != null && !preference.getWorkMode().isBlank()) {
                sb.append("Work Mode: ").append(preference.getWorkMode().trim()).append(". ");
            }
            if (preference.getPreferredLocation() != null && !preference.getPreferredLocation().isBlank()) {
                sb.append("Preferred Location: ").append(preference.getPreferredLocation().trim()).append(". ");
            }
        }

        List<String> canonicalSkills = extractCanonicalSkills(userSkills);
        if (!canonicalSkills.isEmpty()) {
            sb.append("Skills: ").append(String.join(", ", canonicalSkills)).append(". ");
            List<String> clusters = extractTopClusters(canonicalSkills);
            if (!clusters.isEmpty()) {
                sb.append("Domains: ").append(String.join(", ", clusters)).append(".");
            }
        }

        return sb.toString().trim();
    }

    public String buildJobSemanticText(Job job) {
        StringBuilder sb = new StringBuilder();
        if (job.getTitle() != null && !job.getTitle().isBlank()) {
            sb.append("Role: ").append(job.getTitle().trim()).append(". ");
        }
        if (job.getCompany() != null && job.getCompany().getName() != null) {
            sb.append("Company: ").append(job.getCompany().getName().trim()).append(". ");
        }
        if (job.getEmploymentType() != null) {
            sb.append("Employment Type: ").append(job.getEmploymentType().name().replace('_', ' ')).append(". ");
        }
        if (job.getWorkMode() != null) {
            sb.append("Work Mode: ").append(job.getWorkMode().name().replace('_', ' ')).append(". ");
        }
        if (job.getLocation() != null && !job.getLocation().isBlank()) {
            sb.append("Location: ").append(job.getLocation().trim()).append(". ");
        }
        if (job.getRequiredSkills() != null && !job.getRequiredSkills().isEmpty()) {
            String skills = job.getRequiredSkills().stream()
                    .filter(rs -> rs != null && rs.getSkill() != null && rs.getSkill().getName() != null)
                    .map(rs -> skillTaxonomyService.normalize(rs.getSkill().getName()))
                    .distinct()
                    .collect(Collectors.joining(", "));
            if (!skills.isBlank()) {
                sb.append("Required Skills: ").append(skills).append(". ");
            }
        }
        if (job.getDescription() != null && !job.getDescription().isBlank()) {
            sb.append("Description: ").append(job.getDescription().trim());
        }
        return sb.toString().trim();
    }

    private List<String> buildHighlights(
            double ruleScore,
            double semanticScore,
            boolean hybridActive,
            List<UserSkill> userSkills,
            List<String> matchedSkills,
            List<RelatedSkillMatch> relatedMatchedSkills,
            List<String> missingSkills) {

        List<String> highlights = new ArrayList<>();

        int matchedCount = matchedSkills == null ? 0 : matchedSkills.size();
        int missingCount = missingSkills == null ? 0 : missingSkills.size();
        int totalRequired = matchedCount + missingCount;

        if (totalRequired > 0 && matchedCount > 0) {
            highlights.add(matchedCount + " of " + totalRequired + " required skills matched directly");
        }

        if (relatedMatchedSkills != null && !relatedMatchedSkills.isEmpty()) {
            int relCount = relatedMatchedSkills.size();
            highlights.add(relCount + " additional " + (relCount == 1 ? "skill" : "skills")
                    + " bridged via your related/transferable stack");
        }

        if (hybridActive) {
            List<String> topClusters = extractTopClusters(extractCanonicalSkills(userSkills));
            String stackSuffix = topClusters.isEmpty()
                    ? "your profile"
                    : "your " + String.join(" & ", topClusters) + " stack";

            if (semanticScore >= 55.0) {
                highlights.add(String.format(Locale.ROOT,
                        "Strong semantic alignment (%.0f%%) with %s", semanticScore, stackSuffix));
            } else if (semanticScore >= 30.0) {
                highlights.add(String.format(Locale.ROOT,
                        "Good contextual fit (%.0f%%) with %s", semanticScore, stackSuffix));
            }
        } else if (ruleScore >= 75.0) {
            highlights.add("Strong deterministic fit across eligibility, skills, and preferences");
        }

        return highlights;
    }

    private List<String> extractCanonicalSkills(List<UserSkill> userSkills) {
        if (userSkills == null || userSkills.isEmpty()) {
            return List.of();
        }
        return userSkills.stream()
                .filter(us -> us != null && us.getSkill() != null && us.getSkill().getName() != null)
                .map(us -> skillTaxonomyService.normalize(us.getSkill().getName()))
                .filter(s -> !s.isBlank())
                .distinct()
                .toList();
    }

    private List<String> extractTopClusters(List<String> canonicalSkills) {
        if (canonicalSkills.isEmpty()) {
            return List.of();
        }
        Map<String, Integer> counts = new LinkedHashMap<>();
        for (String skill : canonicalSkills) {
            String cluster = skillTaxonomyService.getCluster(skill);
            if (!SkillTaxonomyService.DEFAULT_CLUSTER.equals(cluster)) {
                counts.merge(cluster, 1, Integer::sum);
            }
        }
        return counts.entrySet().stream()
                .sorted(Map.Entry.<String, Integer>comparingByValue().reversed())
                .limit(2)
                .map(Map.Entry::getKey)
                .toList();
    }

    private double clampScore(double score) {
        return Math.max(0.0, Math.min(100.0, score));
    }

    private double round1(double value) {
        return Math.round(value * 10.0) / 10.0;
    }
}
