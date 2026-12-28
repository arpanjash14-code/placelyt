package com.placelyt.placelyt.controller;

import com.placelyt.placelyt.dto.SkillIntelligenceResponse;
import com.placelyt.placelyt.dto.SkillNormalizationResponse;
import com.placelyt.placelyt.dto.StudentSkillIntelligenceResponse;
import com.placelyt.placelyt.entity.UserSkill;
import com.placelyt.placelyt.matching.SkillTaxonomyService;
import com.placelyt.placelyt.repository.UserSkillRepository;
import com.placelyt.placelyt.service.AuthenticatedUserService;
import com.placelyt.placelyt.service.SkillIntelligenceService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/skills")
public class SkillIntelligenceController {

    private final SkillTaxonomyService skillTaxonomyService;
    private final SkillIntelligenceService skillIntelligenceService;
    private final UserSkillRepository userSkillRepository;
    private final AuthenticatedUserService authenticatedUserService;

    public SkillIntelligenceController(
            SkillTaxonomyService skillTaxonomyService,
            SkillIntelligenceService skillIntelligenceService,
            UserSkillRepository userSkillRepository,
            AuthenticatedUserService authenticatedUserService) {
        this.skillTaxonomyService = skillTaxonomyService;
        this.skillIntelligenceService = skillIntelligenceService;
        this.userSkillRepository = userSkillRepository;
        this.authenticatedUserService = authenticatedUserService;
    }

    /**
     * Phase 9.1: Normalize any raw skill name into its canonical name, domain cluster,
     * aliases, related skills, and transferable skills.
     */
    @GetMapping("/normalize")
    public ResponseEntity<SkillNormalizationResponse> normalizeSkill(
            @RequestParam("name") String name) {

        return ResponseEntity.ok(
                skillTaxonomyService.inspectSkill(name)
        );
    }

    /**
     * Phase 9.1: Analyze the authenticated student's skill stack into domain clusters,
     * high-signal suggested next skills, and transferable capabilities.
     */
    @GetMapping("/me/intelligence")
    public ResponseEntity<StudentSkillIntelligenceResponse> getMySkillIntelligence() {
        Long userId = authenticatedUserService.getCurrentUserId();
        List<UserSkill> userSkills = userSkillRepository.findByUserId(userId);

        List<String> skillNames = userSkills.stream()
                .filter(us -> us != null && us.getSkill() != null && us.getSkill().getName() != null)
                .map(us -> us.getSkill().getName())
                .toList();

        return ResponseEntity.ok(
                skillTaxonomyService.analyzeStudentStack(skillNames)
        );
    }

    /**
     * Phase 9.1: Analyze a list of skills for related & transferable relationships
     * (AI-enhanced with deterministic taxonomy fallback).
     */
    @PostMapping("/intelligence")
    public ResponseEntity<SkillIntelligenceResponse> analyzeSkills(
            @RequestBody List<String> skillNames) {

        return ResponseEntity.ok(
                skillIntelligenceService.analyzeSkills(skillNames)
        );
    }
}
