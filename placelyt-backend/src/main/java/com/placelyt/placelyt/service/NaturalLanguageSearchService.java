package com.placelyt.placelyt.service;

import com.placelyt.placelyt.ai.embedding.EmbeddingResult;
import com.placelyt.placelyt.ai.embedding.EmbeddingService;
import com.placelyt.placelyt.ai.embedding.VectorMath;
import com.placelyt.placelyt.ai.guardrail.AiGuardrailService;
import com.placelyt.placelyt.dto.JobResponse;
import com.placelyt.placelyt.dto.NaturalLanguageJobSearchResponse;
import com.placelyt.placelyt.dto.ParsedJobSearchFilters;
import com.placelyt.placelyt.entity.EmploymentType;
import com.placelyt.placelyt.entity.JobStatus;
import com.placelyt.placelyt.entity.WorkMode;
import com.placelyt.placelyt.matching.SkillTaxonomyService;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Natural-Language Career Search Engine (Phase 9.8).
 *
 * Translates plain-English queries (e.g. "remote Java Spring Boot internships in Bangalore above 50k")
 * into structured Placelyt job filters, applies hard deterministic filter gates, ranks surviving jobs
 * using skill + keyword + semantic cosine similarity, and gracefully relaxes over-constrained filters
 * when zero exact matches exist.
 */
@Service
public class NaturalLanguageSearchService {

    public static final String PARSER_DETERMINISTIC = "DETERMINISTIC";
    private static final int DEFAULT_LIMIT = 20;
    private static final int MAX_LIMIT = 50;

    private static final Pattern LPA_PATTERN =
            Pattern.compile("(?i)(?:above|over|min(?:imum)?|>=?|at\\s+least)?\\s*(\\d+(?:\\.\\d+)?)\\s*(?:lpa|lakhs?|lac|l\\b)");
    private static final Pattern K_SALARY_PATTERN =
            Pattern.compile("(?i)(?:above|over|min(?:imum)?|>=?|at\\s+least)?\\s*(?:₹|rs\\.?|inr)?\\s*(\\d+(?:\\.\\d+)?)\\s*k\\+?\\b");
    private static final Pattern RAW_SALARY_PATTERN =
            Pattern.compile("(?i)(?:above|over|paying|stipend|salary|min(?:imum)?|>=?)\\s*(?:₹|rs\\.?|inr)?\\s*(\\d{5,7})\\b");
    private static final Pattern GRAD_YEAR_PATTERN =
            Pattern.compile("\\b(202[4-9]|203[0-2])\\b");

    private static final Map<String, String> KNOWN_LOCATIONS = new LinkedHashMap<>();
    static {
        KNOWN_LOCATIONS.put("bangalore", "Bangalore");
        KNOWN_LOCATIONS.put("bengaluru", "Bangalore");
        KNOWN_LOCATIONS.put("hyderabad", "Hyderabad");
        KNOWN_LOCATIONS.put("pune", "Pune");
        KNOWN_LOCATIONS.put("mumbai", "Mumbai");
        KNOWN_LOCATIONS.put("delhi", "Delhi");
        KNOWN_LOCATIONS.put("new delhi", "Delhi");
        KNOWN_LOCATIONS.put("ncr", "Delhi");
        KNOWN_LOCATIONS.put("noida", "Noida");
        KNOWN_LOCATIONS.put("gurgaon", "Gurgaon");
        KNOWN_LOCATIONS.put("gurugram", "Gurgaon");
        KNOWN_LOCATIONS.put("chennai", "Chennai");
        KNOWN_LOCATIONS.put("kolkata", "Kolkata");
        KNOWN_LOCATIONS.put("ahmedabad", "Ahmedabad");
        KNOWN_LOCATIONS.put("san francisco", "San Francisco");
        KNOWN_LOCATIONS.put("seattle", "Seattle");
        KNOWN_LOCATIONS.put("new york", "New York");
        KNOWN_LOCATIONS.put("london", "London");
    }

    private static final List<String> ROLE_TERMS = List.of(
            "backend", "frontend", "fullstack", "full stack", "full-stack",
            "data scientist", "data analyst", "data engineer", "machine learning",
            "ai engineer", "devops", "cloud", "sde", "software engineer", "software developer",
            "mobile", "android", "ios", "embedded", "vlsi", "firmware", "hardware",
            "security", "cybersecurity", "qa", "testing", "product", "ui", "ux"
    );

    private final JobService jobService;
    private final SkillTaxonomyService skillTaxonomyService;
    private final EmbeddingService embeddingService;
    private final AiGuardrailService aiGuardrailService;

    public NaturalLanguageSearchService(
            JobService jobService,
            SkillTaxonomyService skillTaxonomyService,
            EmbeddingService embeddingService) {
        this(jobService, skillTaxonomyService, embeddingService, new AiGuardrailService());
    }

    @org.springframework.beans.factory.annotation.Autowired
    public NaturalLanguageSearchService(
            JobService jobService,
            SkillTaxonomyService skillTaxonomyService,
            EmbeddingService embeddingService,
            AiGuardrailService aiGuardrailService) {
        this.jobService = jobService;
        this.skillTaxonomyService = skillTaxonomyService;
        this.embeddingService = embeddingService;
        this.aiGuardrailService = aiGuardrailService;
    }

    public ParsedJobSearchFilters parseQuery(String rawQuery) {
        String query = aiGuardrailService.sanitizeUserInput(rawQuery, AiGuardrailService.MAX_SEARCH_QUERY_CHARS);
        String lower = query.toLowerCase(Locale.ROOT);

        WorkMode workMode = extractWorkMode(lower);
        EmploymentType employmentType = extractEmploymentType(lower);
        String location = extractLocation(lower);
        List<String> skills = skillTaxonomyService.extractSkillsFromText(query);
        Double minSalary = extractMinSalary(query);
        Integer gradYear = extractGraduationYear(query);
        List<String> roleKeywords = extractRoleKeywords(lower);

        return new ParsedJobSearchFilters(
                workMode,
                employmentType,
                location,
                skills,
                minSalary,
                gradYear,
                roleKeywords,
                PARSER_DETERMINISTIC
        );
    }

    public NaturalLanguageJobSearchResponse search(String rawQuery, Integer requestedLimit) {
        String query = rawQuery == null ? "" : rawQuery.trim();
        if (query.isEmpty()) {
            throw new IllegalArgumentException("Search query must not be empty.");
        }

        int limit = requestedLimit == null
                ? DEFAULT_LIMIT
                : Math.max(1, Math.min(MAX_LIMIT, requestedLimit));

        ParsedJobSearchFilters filters = parseQuery(query);

        // Load all active/open jobs (fall back to all jobs if status is unset in test fixtures)
        List<JobResponse> allJobs = jobService.getAllJobs().stream()
                .filter(j -> j.getStatus() == null || j.getStatus() == JobStatus.OPEN)
                .toList();

        // Stage 1: Hard deterministic filter gate
        List<JobResponse> strictMatches = allJobs.stream()
                .filter(job -> matchesHardFilters(job, filters, true))
                .toList();

        boolean relaxed = false;
        List<JobResponse> candidates = strictMatches;

        // Stage 2: Graceful relaxation if strict filters return 0 results
        if (candidates.isEmpty() && !allJobs.isEmpty()) {
            relaxed = true;
            // First try relaxing location & salary while keeping workMode/employmentType
            candidates = allJobs.stream()
                    .filter(job -> matchesHardFilters(job, filters, false))
                    .toList();
            if (candidates.isEmpty()) {
                candidates = allJobs;
            }
        }

        // Stage 3: Hybrid Skill + Role Keyword + Semantic Cosine Ranking
        EmbeddingResult queryEmb = embeddingService.embed(query);
        List<ScoredJob> scored = new ArrayList<>(candidates.size());

        for (JobResponse job : candidates) {
            double score = scoreJob(job, filters, queryEmb.vector());
            scored.add(new ScoredJob(job, score));
        }

        scored.sort((a, b) -> Double.compare(b.score, a.score));

        // When strict filters returned candidates AND user specified skills/roles, filter out zero-relevance noise if relaxed
        List<JobResponse> rankedResults = scored.stream()
                .limit(limit)
                .map(s -> s.job)
                .toList();

        String explanation = buildExplanation(filters, rankedResults.size(), relaxed);

        return new NaturalLanguageJobSearchResponse(
                query,
                filters,
                rankedResults.size(),
                relaxed,
                explanation,
                rankedResults
        );
    }

    private boolean matchesHardFilters(JobResponse job, ParsedJobSearchFilters f, boolean includeLocationAndSalary) {
        if (f.getWorkMode() != null && job.getWorkMode() != f.getWorkMode()) {
            return false;
        }
        if (f.getEmploymentType() != null && job.getEmploymentType() != f.getEmploymentType()) {
            return false;
        }
        if (f.getGraduationYear() != null
                && job.getEligibleGraduationYear() != null
                && !job.getEligibleGraduationYear().equals(f.getGraduationYear())) {
            return false;
        }
        if (includeLocationAndSalary) {
            if (f.getLocation() != null && !f.getLocation().isBlank()) {
                String jobLoc = job.getLocation() == null ? "" : job.getLocation().toLowerCase(Locale.ROOT);
                String targetLoc = f.getLocation().toLowerCase(Locale.ROOT);
                boolean matchesLoc = jobLoc.contains(targetLoc)
                        || ("bangalore".equals(targetLoc) && jobLoc.contains("bengaluru"))
                        || ("gurgaon".equals(targetLoc) && jobLoc.contains("gurugram"));
                if (!matchesLoc) {
                    return false;
                }
            }
            if (f.getMinSalary() != null) {
                Double jobMax = job.getMaximumSalary() != null ? job.getMaximumSalary() : job.getMinimumSalary();
                if (jobMax != null && jobMax < f.getMinSalary()) {
                    return false;
                }
            }
        }
        return true;
    }

    private double scoreJob(JobResponse job, ParsedJobSearchFilters filters, float[] queryVector) {
        String jobText = buildJobSearchText(job);
        String jobTextLower = jobText.toLowerCase(Locale.ROOT);

        // 1. Canonical Skill Match Score (0..1)
        double skillScore = 0.0;
        if (filters.getSkills() != null && !filters.getSkills().isEmpty()) {
            List<String> jobSkills = extractJobCanonicalSkills(job);
            double matched = 0.0;
            for (String wantedSkill : filters.getSkills()) {
                boolean exact = jobSkills.stream()
                        .anyMatch(js -> skillTaxonomyService.areCanonicallyEqual(js, wantedSkill));
                if (exact) {
                    matched += 1.0;
                } else if (skillTaxonomyService.findRelatedMatch(wantedSkill, jobSkills).isPresent()) {
                    matched += 0.5;
                }
            }
            skillScore = matched / filters.getSkills().size();
        }

        // 2. Role Keyword Match Score (0..1)
        double roleScore = 0.0;
        if (filters.getRoleKeywords() != null && !filters.getRoleKeywords().isEmpty()) {
            int hits = 0;
            for (String kw : filters.getRoleKeywords()) {
                if (jobTextLower.contains(kw)) {
                    hits++;
                }
            }
            roleScore = (double) hits / filters.getRoleKeywords().size();
        }

        // 3. Semantic Cosine Similarity (0..1)
        EmbeddingResult jobEmb = embeddingService.embed(jobText);
        double cosine = Math.max(0.0, VectorMath.cosineSimilarity(queryVector, jobEmb.vector()));

        boolean hasSkills = filters.getSkills() != null && !filters.getSkills().isEmpty();
        boolean hasRoles = filters.getRoleKeywords() != null && !filters.getRoleKeywords().isEmpty();

        if (hasSkills && hasRoles) {
            return (0.50 * skillScore) + (0.25 * roleScore) + (0.25 * cosine);
        }
        if (hasSkills) {
            return (0.65 * skillScore) + (0.35 * cosine);
        }
        if (hasRoles) {
            return (0.55 * roleScore) + (0.45 * cosine);
        }
        return cosine;
    }

    private List<String> extractJobCanonicalSkills(JobResponse job) {
        LinkedHashSet<String> set = new LinkedHashSet<>();
        if (job.getRequiredSkills() != null) {
            for (String s : job.getRequiredSkills()) {
                String norm = skillTaxonomyService.normalize(s);
                if (!norm.isBlank()) {
                    set.add(norm);
                }
            }
        }
        if (job.getDescription() != null) {
            set.addAll(skillTaxonomyService.extractSkillsFromText(job.getDescription()));
        }
        return new ArrayList<>(set);
    }

    private String buildJobSearchText(JobResponse job) {
        StringBuilder sb = new StringBuilder();
        if (job.getTitle() != null) sb.append(job.getTitle()).append(' ');
        if (job.getCompanyName() != null) sb.append(job.getCompanyName()).append(' ');
        if (job.getLocation() != null) sb.append(job.getLocation()).append(' ');
        if (job.getWorkMode() != null) sb.append(job.getWorkMode().name()).append(' ');
        if (job.getEmploymentType() != null) sb.append(job.getEmploymentType().name()).append(' ');
        if (job.getRequiredSkills() != null && !job.getRequiredSkills().isEmpty()) {
            sb.append(String.join(", ", job.getRequiredSkills())).append(' ');
        }
        if (job.getDescription() != null) sb.append(job.getDescription());
        return sb.toString();
    }

    private WorkMode extractWorkMode(String lower) {
        if (Pattern.compile("\\b(remote|wfh|work from home)\\b").matcher(lower).find()) {
            return WorkMode.REMOTE;
        }
        if (Pattern.compile("\\bhybrid\\b").matcher(lower).find()) {
            return WorkMode.HYBRID;
        }
        if (Pattern.compile("\\b(onsite|on-site|in-office|office)\\b").matcher(lower).find()) {
            return WorkMode.ONSITE;
        }
        return null;
    }

    private EmploymentType extractEmploymentType(String lower) {
        if (Pattern.compile("\\b(intern|interns|internship|internships|summer intern)\\b").matcher(lower).find()) {
            return EmploymentType.INTERNSHIP;
        }
        if (Pattern.compile("\\b(full[-\\s]?time|fte|permanent)\\b").matcher(lower).find()) {
            return EmploymentType.FULL_TIME;
        }
        if (Pattern.compile("\\b(part[-\\s]?time)\\b").matcher(lower).find()) {
            return EmploymentType.PART_TIME;
        }
        if (Pattern.compile("\\b(contract|freelance)\\b").matcher(lower).find()) {
            return EmploymentType.CONTRACT;
        }
        if (Pattern.compile("\\b(apprentice|apprenticeship)\\b").matcher(lower).find()) {
            return EmploymentType.APPRENTICESHIP;
        }
        return null;
    }

    private String extractLocation(String lower) {
        for (Map.Entry<String, String> entry : KNOWN_LOCATIONS.entrySet()) {
            String regex = "\\b" + Pattern.quote(entry.getKey()) + "\\b";
            if (Pattern.compile(regex).matcher(lower).find()) {
                return entry.getValue();
            }
        }
        return null;
    }

    private Double extractMinSalary(String query) {
        Matcher lpa = LPA_PATTERN.matcher(query);
        if (lpa.find()) {
            return Double.parseDouble(lpa.group(1)) * 100_000.0;
        }
        Matcher k = K_SALARY_PATTERN.matcher(query);
        if (k.find()) {
            return Double.parseDouble(k.group(1)) * 1_000.0;
        }
        Matcher raw = RAW_SALARY_PATTERN.matcher(query);
        if (raw.find()) {
            return Double.parseDouble(raw.group(1));
        }
        return null;
    }

    private Integer extractGraduationYear(String query) {
        Matcher m = GRAD_YEAR_PATTERN.matcher(query);
        if (m.find()) {
            return Integer.parseInt(m.group(1));
        }
        return null;
    }

    private List<String> extractRoleKeywords(String lower) {
        List<String> found = new ArrayList<>();
        for (String term : ROLE_TERMS) {
            if (Pattern.compile("\\b" + Pattern.quote(term) + "\\b").matcher(lower).find()) {
                found.add(term);
            }
        }
        return found;
    }

    private String buildExplanation(ParsedJobSearchFilters f, int matchCount, boolean relaxed) {
        List<String> parts = new ArrayList<>();
        if (f.getWorkMode() != null) parts.add(f.getWorkMode().name().toLowerCase(Locale.ROOT));
        if (f.getEmploymentType() != null) parts.add(f.getEmploymentType().name().replace('_', ' ').toLowerCase(Locale.ROOT));
        if (f.getSkills() != null && !f.getSkills().isEmpty()) {
            parts.add("skills: " + String.join(", ", f.getSkills()));
        }
        if (f.getLocation() != null) parts.add("in " + f.getLocation());
        if (f.getMinSalary() != null) parts.add("min ₹" + Math.round(f.getMinSalary()));
        if (f.getGraduationYear() != null) parts.add(f.getGraduationYear() + " batch");

        String filterSummary = parts.isEmpty() ? "semantic relevance" : String.join(" · ", parts);
        if (relaxed) {
            return "No exact match for all filters (" + filterSummary + ") — showing " + matchCount + " closest matches.";
        }
        return "Showing " + matchCount + " match" + (matchCount == 1 ? "" : "es") + " ranked by " + filterSummary + ".";
    }

    private record ScoredJob(JobResponse job, double score) {
    }
}
