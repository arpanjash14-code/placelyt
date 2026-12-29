package com.placelyt.placelyt.service;

import com.placelyt.placelyt.dto.JobRecommendationResponse;
import com.placelyt.placelyt.dto.RelatedSkillMatch;
import com.placelyt.placelyt.entity.Job;
import com.placelyt.placelyt.entity.JobRequiredSkill;
import com.placelyt.placelyt.entity.JobStatus;
import com.placelyt.placelyt.entity.Preference;
import com.placelyt.placelyt.entity.StudentProfile;
import com.placelyt.placelyt.entity.UserSkill;
import com.placelyt.placelyt.matching.HybridJobMatchingEngine;
import com.placelyt.placelyt.matching.HybridMatchResult;
import com.placelyt.placelyt.matching.JobMatchingEngine;
import com.placelyt.placelyt.matching.SkillMatchingEngine;
import com.placelyt.placelyt.repository.JobRepository;
import com.placelyt.placelyt.repository.PreferenceRepository;
import com.placelyt.placelyt.repository.StudentProfileRepository;
import com.placelyt.placelyt.repository.UserSkillRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

@Service
public class RecommendationService {

    private final StudentProfileRepository studentProfileRepository;
    private final PreferenceRepository preferenceRepository;
    private final UserSkillRepository userSkillRepository;
    private final JobRepository jobRepository;
    private final JobMatchingEngine jobMatchingEngine;
    private final SkillMatchingEngine skillMatchingEngine;
    private final HybridJobMatchingEngine hybridJobMatchingEngine;

    public RecommendationService(
            StudentProfileRepository studentProfileRepository,
            PreferenceRepository preferenceRepository,
            UserSkillRepository userSkillRepository,
            JobRepository jobRepository,
            JobMatchingEngine jobMatchingEngine,
            SkillMatchingEngine skillMatchingEngine) {
        this(
                studentProfileRepository,
                preferenceRepository,
                userSkillRepository,
                jobRepository,
                jobMatchingEngine,
                skillMatchingEngine,
                null
        );
    }

    @Autowired
    public RecommendationService(
            StudentProfileRepository studentProfileRepository,
            PreferenceRepository preferenceRepository,
            UserSkillRepository userSkillRepository,
            JobRepository jobRepository,
            JobMatchingEngine jobMatchingEngine,
            SkillMatchingEngine skillMatchingEngine,
            HybridJobMatchingEngine hybridJobMatchingEngine) {

        this.studentProfileRepository = studentProfileRepository;
        this.preferenceRepository = preferenceRepository;
        this.userSkillRepository = userSkillRepository;
        this.jobRepository = jobRepository;
        this.jobMatchingEngine = jobMatchingEngine;
        this.skillMatchingEngine = skillMatchingEngine;
        this.hybridJobMatchingEngine = hybridJobMatchingEngine;
    }

    public List<JobRecommendationResponse> getRecommendations(Long userId) {

        StudentProfile student =
                studentProfileRepository
                        .findByUserId(userId)
                        .orElseThrow(() ->
                                new IllegalArgumentException(
                                        "Student profile not found"
                                )
                        );

        Preference preference =
                preferenceRepository
                        .findByUserId(userId)
                        .orElse(null);

        List<UserSkill> userSkills =
                userSkillRepository
                        .findByUserId(userId);

        List<Job> jobs =
                jobRepository.findByStatus(
                        JobStatus.OPEN
                );

        float[] studentVector = hybridJobMatchingEngine != null
                ? hybridJobMatchingEngine.embedStudentProfile(student, preference, userSkills)
                : new float[0];

        return jobs.stream()
                .filter(job -> jobMatchingEngine.isEligible(student, job))
                .map(job -> createRecommendation(student, preference, userSkills, studentVector, job))
                .sorted(
                        Comparator.comparingDouble(
                                JobRecommendationResponse::getMatchScore
                        ).reversed()
                )
                .toList();
    }

    private JobRecommendationResponse createRecommendation(
            StudentProfile student,
            Preference preference,
            List<UserSkill> userSkills,
            float[] studentVector,
            Job job) {

        double ruleScore =
                jobMatchingEngine.calculateMatchScore(
                        student,
                        preference,
                        userSkills,
                        job
                );

        List<String> requiredSkillNames = getRequiredSkillNames(job);

        List<String> matchedSkills = skillMatchingEngine.findMatchedSkillNames(
                requiredSkillNames,
                userSkills
        );

        List<RelatedSkillMatch> relatedMatchedSkills = skillMatchingEngine.findRelatedMatches(
                requiredSkillNames,
                userSkills
        );

        List<String> missingSkills = skillMatchingEngine.findMissingSkillNames(
                requiredSkillNames,
                userSkills
        );

        JobRecommendationResponse response = new JobRecommendationResponse();
        response.setJobId(job.getId());
        response.setJobTitle(job.getTitle());
        response.setCompanyName(job.getCompany().getName());
        response.setEligible(true);
        response.setMatchedSkills(matchedSkills);
        response.setRelatedMatchedSkills(relatedMatchedSkills);
        response.setMissingSkills(missingSkills);

        if (hybridJobMatchingEngine != null) {
            HybridMatchResult hybrid = hybridJobMatchingEngine.fuseScore(
                    ruleScore,
                    studentVector,
                    student,
                    preference,
                    userSkills,
                    job,
                    matchedSkills,
                    relatedMatchedSkills,
                    missingSkills
            );
            response.setMatchScore(hybrid.hybridScore());
            response.setRuleScore(hybrid.ruleScore());
            response.setSemanticScore(hybrid.semanticScore());
            response.setMatchingStrategy(hybrid.matchingStrategy());
            response.setMatchHighlights(hybrid.matchHighlights());
        } else {
            response.setMatchScore(ruleScore);
            response.setRuleScore(ruleScore);
            response.setSemanticScore(0.0);
            response.setMatchingStrategy(HybridJobMatchingEngine.STRATEGY_DETERMINISTIC);
            response.setMatchHighlights(List.of());
        }

        return response;
    }

    private List<String> getRequiredSkillNames(Job job) {
        List<String> requiredSkillNames = new ArrayList<>();

        if (job == null
                || job.getRequiredSkills() == null
                || job.getRequiredSkills().isEmpty()) {
            return requiredSkillNames;
        }

        for (JobRequiredSkill requiredSkill : job.getRequiredSkills()) {
            if (requiredSkill == null
                    || requiredSkill.getSkill() == null
                    || requiredSkill.getSkill().getName() == null) {
                continue;
            }
            requiredSkillNames.add(requiredSkill.getSkill().getName());
        }

        return requiredSkillNames;
    }
}
