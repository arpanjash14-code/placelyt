package com.placelyt.placelyt.service;

import com.placelyt.placelyt.ai.embedding.EmbeddingService;
import com.placelyt.placelyt.ai.vector.VectorSearchHit;
import com.placelyt.placelyt.ai.vector.VectorStore;
import com.placelyt.placelyt.dto.SemanticIndexStatusResponse;
import com.placelyt.placelyt.dto.SemanticSearchResponse;
import com.placelyt.placelyt.entity.*;
import com.placelyt.placelyt.matching.SkillTaxonomyService;
import com.placelyt.placelyt.repository.CareerPathRepository;
import com.placelyt.placelyt.repository.CareerPathSkillRepository;
import com.placelyt.placelyt.repository.JobRepository;
import com.placelyt.placelyt.repository.SkillRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.stream.Collectors;

/**
 * Manages semantic document construction, indexing, and vector similarity retrieval
 * across Placelyt's core entities (Jobs, Skills, Career Paths).
 */
@Service
public class SemanticIndexService {

    private final VectorStore vectorStore;
    private final EmbeddingService embeddingService;
    private final SkillTaxonomyService skillTaxonomyService;
    private final JobRepository jobRepository;
    private final SkillRepository skillRepository;
    private final CareerPathRepository careerPathRepository;
    private final CareerPathSkillRepository careerPathSkillRepository;

    public SemanticIndexService(
            VectorStore vectorStore,
            EmbeddingService embeddingService,
            SkillTaxonomyService skillTaxonomyService,
            JobRepository jobRepository,
            SkillRepository skillRepository,
            CareerPathRepository careerPathRepository,
            CareerPathSkillRepository careerPathSkillRepository) {
        this.vectorStore = vectorStore;
        this.embeddingService = embeddingService;
        this.skillTaxonomyService = skillTaxonomyService;
        this.jobRepository = jobRepository;
        this.skillRepository = skillRepository;
        this.careerPathRepository = careerPathRepository;
        this.careerPathSkillRepository = careerPathSkillRepository;
    }

    /**
     * Rebuilds/updates embeddings for all open jobs, skills, and career paths.
     * Unchanged records are skipped automatically via SHA-256 content hashing.
     */
    @Transactional
    public SemanticIndexStatusResponse reindexAll() {
        int[] jobCounts = reindexJobsInternal();
        int[] skillCounts = reindexSkillsInternal();
        int[] careerCounts = reindexCareerPathsInternal();

        int indexed = jobCounts[0] + skillCounts[0] + careerCounts[0];
        int skipped = jobCounts[1] + skillCounts[1] + careerCounts[1];

        return buildStatusResponse(indexed, skipped);
    }

    @Transactional
    public SemanticIndexStatusResponse reindexType(VectorEntityType entityType) {
        if (entityType == null) {
            return reindexAll();
        }
        int[] counts = switch (entityType) {
            case JOB -> reindexJobsInternal();
            case SKILL -> reindexSkillsInternal();
            case CAREER_PATH -> reindexCareerPathsInternal();
            case STUDENT_PROFILE -> new int[]{0, 0};
        };
        return buildStatusResponse(counts[0], counts[1]);
    }

    @Transactional
    public boolean indexJob(Job job) {
        if (job == null || job.getId() == null) {
            return false;
        }
        String title = buildJobTitle(job);
        String text = buildJobDocumentText(job);
        return vectorStore.upsert(VectorEntityType.JOB, job.getId(), title, text, null);
    }

    @Transactional
    public SemanticSearchResponse search(
            String query,
            VectorEntityType entityType,
            int topK,
            double minScore) {

        int safeTopK = Math.max(1, Math.min(25, topK));
        double safeMinScore = Math.max(-1.0, Math.min(1.0, minScore));
        String safeQuery = query == null ? "" : query.trim();

        ensureIndexed(entityType);

        List<VectorSearchHit> hits = safeQuery.isEmpty()
                ? List.of()
                : vectorStore.searchByText(safeQuery, entityType, safeTopK, safeMinScore);

        return new SemanticSearchResponse(
                safeQuery,
                entityType,
                embeddingService.getActiveProviderName(),
                embeddingService.getActiveModelName(),
                hits.size(),
                hits
        );
    }

    @Transactional(readOnly = true)
    public SemanticIndexStatusResponse getStatus() {
        return buildStatusResponse(0, 0);
    }

    /**
     * Lazy auto-indexing: ensures the requested namespace has vectors before searching
     * so semantic search works immediately without manual admin bootstrapping.
     */
    private void ensureIndexed(VectorEntityType entityType) {
        if (entityType == null) {
            if (vectorStore.countByEntityType(VectorEntityType.JOB) == 0) {
                reindexJobsInternal();
            }
            if (vectorStore.countByEntityType(VectorEntityType.SKILL) == 0) {
                reindexSkillsInternal();
            }
            if (vectorStore.countByEntityType(VectorEntityType.CAREER_PATH) == 0) {
                reindexCareerPathsInternal();
            }
            return;
        }

        if (vectorStore.countByEntityType(entityType) > 0) {
            return;
        }

        switch (entityType) {
            case JOB -> reindexJobsInternal();
            case SKILL -> reindexSkillsInternal();
            case CAREER_PATH -> reindexCareerPathsInternal();
            case STUDENT_PROFILE -> { /* indexed on demand per student */ }
        }
    }

    private int[] reindexJobsInternal() {
        List<Job> openJobs = jobRepository.findByStatus(JobStatus.OPEN);
        int indexed = 0;
        int skipped = 0;
        for (Job job : openJobs) {
            boolean updated = indexJob(job);
            if (updated) {
                indexed++;
            } else {
                skipped++;
            }
        }
        return new int[]{indexed, skipped};
    }

    private int[] reindexSkillsInternal() {
        List<Skill> skills = skillRepository.findAll();
        int indexed = 0;
        int skipped = 0;
        for (Skill skill : skills) {
            if (skill.getId() == null || skill.getName() == null || skill.getName().isBlank()) {
                continue;
            }
            String text = buildSkillDocumentText(skill);
            boolean updated = vectorStore.upsert(
                    VectorEntityType.SKILL,
                    skill.getId(),
                    skillTaxonomyService.normalize(skill.getName()),
                    text,
                    null
            );
            if (updated) {
                indexed++;
            } else {
                skipped++;
            }
        }
        return new int[]{indexed, skipped};
    }

    private int[] reindexCareerPathsInternal() {
        List<CareerPath> paths = careerPathRepository.findAll();
        if (paths.isEmpty()) {
            return new int[]{0, 0};
        }

        List<Long> pathIds = paths.stream()
                .map(CareerPath::getId)
                .filter(Objects::nonNull)
                .toList();

        Map<Long, List<String>> skillsByPath = new HashMap<>();
        for (CareerPathSkill cps : careerPathSkillRepository.findByCareerPathIdIn(pathIds)) {
            if (cps.getCareerPath() != null && cps.getSkill() != null && cps.getSkill().getName() != null) {
                skillsByPath
                        .computeIfAbsent(cps.getCareerPath().getId(), k -> new ArrayList<>())
                        .add(cps.getSkill().getName());
            }
        }

        int indexed = 0;
        int skipped = 0;
        for (CareerPath path : paths) {
            if (path.getId() == null || path.getName() == null || path.getName().isBlank()) {
                continue;
            }
            List<String> pathSkills = skillsByPath.getOrDefault(path.getId(), List.of());
            String text = buildCareerPathDocumentText(path, pathSkills);
            boolean updated = vectorStore.upsert(
                    VectorEntityType.CAREER_PATH,
                    path.getId(),
                    path.getName(),
                    text,
                    null
            );
            if (updated) {
                indexed++;
            } else {
                skipped++;
            }
        }
        return new int[]{indexed, skipped};
    }

    public String buildJobDocumentText(Job job) {
        StringBuilder sb = new StringBuilder();
        if (job.getTitle() != null) {
            sb.append("Role: ").append(job.getTitle()).append(". ");
        }
        if (job.getCompany() != null && job.getCompany().getName() != null) {
            sb.append("Company: ").append(job.getCompany().getName()).append(". ");
        }
        if (job.getEmploymentType() != null) {
            sb.append("Type: ").append(job.getEmploymentType().name().replace('_', ' ')).append(". ");
        }
        if (job.getWorkMode() != null) {
            sb.append("Work Mode: ").append(job.getWorkMode().name().replace('_', ' ')).append(". ");
        }
        if (job.getLocation() != null && !job.getLocation().isBlank()) {
            sb.append("Location: ").append(job.getLocation()).append(". ");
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

    public String buildSkillDocumentText(Skill skill) {
        String rawName = skill.getName().trim();
        String canonical = skillTaxonomyService.normalize(rawName);
        String cluster = skillTaxonomyService.getCluster(canonical);
        List<String> aliases = skillTaxonomyService.getAliases(canonical);
        List<String> related = skillTaxonomyService.getRelatedSkills(canonical);
        List<String> transferable = skillTaxonomyService.getTransferableSkills(canonical);

        StringBuilder sb = new StringBuilder();
        sb.append("Skill: ").append(canonical).append(". ");
        sb.append("Domain: ").append(cluster).append(". ");
        if (skill.getCategory() != null && !skill.getCategory().isBlank()) {
            sb.append("Category: ").append(skill.getCategory().trim()).append(". ");
        }
        if (!aliases.isEmpty()) {
            sb.append("Aliases: ").append(String.join(", ", aliases)).append(". ");
        }
        if (!related.isEmpty()) {
            sb.append("Related Skills: ").append(String.join(", ", related)).append(". ");
        }
        if (!transferable.isEmpty()) {
            sb.append("Transferable To: ").append(String.join(", ", transferable)).append(".");
        }
        return sb.toString().trim();
    }

    public String buildCareerPathDocumentText(CareerPath path, List<String> skillNames) {
        StringBuilder sb = new StringBuilder();
        sb.append("Career Path: ").append(path.getName().trim()).append(". ");
        if (path.getDescription() != null && !path.getDescription().isBlank()) {
            sb.append("Overview: ").append(path.getDescription().trim()).append(" ");
        }
        if (skillNames != null && !skillNames.isEmpty()) {
            String normalizedSkills = skillNames.stream()
                    .map(skillTaxonomyService::normalize)
                    .distinct()
                    .collect(Collectors.joining(", "));
            sb.append("Core Skills: ").append(normalizedSkills).append(".");
        }
        return sb.toString().trim();
    }

    private String buildJobTitle(Job job) {
        String title = job.getTitle() != null ? job.getTitle().trim() : "Job #" + job.getId();
        if (job.getCompany() != null && job.getCompany().getName() != null) {
            return title + " — " + job.getCompany().getName().trim();
        }
        return title;
    }

    private SemanticIndexStatusResponse buildStatusResponse(int indexed, int skipped) {
        Map<VectorEntityType, Long> counts = vectorStore.getIndexStats();
        long total = counts.values().stream().mapToLong(Long::longValue).sum();
        return new SemanticIndexStatusResponse(
                embeddingService.getActiveProviderName(),
                embeddingService.getActiveModelName(),
                indexed,
                skipped,
                total,
                counts
        );
    }
}
