package com.placelyt.placelyt.matching;

import com.placelyt.placelyt.ai.embedding.DeterministicLocalEmbeddingProvider;
import com.placelyt.placelyt.ai.embedding.EmbeddingProperties;
import com.placelyt.placelyt.ai.embedding.EmbeddingService;
import com.placelyt.placelyt.ai.embedding.OpenRouterEmbeddingProvider;
import com.placelyt.placelyt.entity.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class HybridJobMatchingEngineTest {

    private HybridJobMatchingEngine hybridEngine;
    private SkillTaxonomyService taxonomyService;

    @BeforeEach
    void setUp() {
        taxonomyService = new SkillTaxonomyService();
        EmbeddingProperties properties = new EmbeddingProperties();
        properties.setProvider("local");
        properties.setDimensions(128);

        DeterministicLocalEmbeddingProvider localProvider =
                new DeterministicLocalEmbeddingProvider(properties, taxonomyService);
        OpenRouterEmbeddingProvider remoteProvider =
                new OpenRouterEmbeddingProvider(properties);
        EmbeddingService embeddingService =
                new EmbeddingService(properties, remoteProvider, localProvider);

        hybridEngine = new HybridJobMatchingEngine(embeddingService, taxonomyService);
    }

    @Test
    void fuseScore_breaksTieInFavorOfSemanticallyAlignedJob() {
        StudentProfile student = new StudentProfile();
        student.setDegree("B.Tech");
        student.setBranch("Computer Science");

        Preference pref = new Preference();
        pref.setPreferredRole("Java Backend Developer");
        pref.setWorkMode("REMOTE");

        List<UserSkill> skills = List.of(
                userSkill("Java"),
                userSkill("Spring Boot"),
                userSkill("MySQL"),
                userSkill("REST APIs")
        );

        float[] studentVec = hybridEngine.embedStudentProfile(student, pref, skills);
        assertTrue(studentVec.length > 0);

        Job backendJob = createJob(
                1L,
                "Backend Microservices Engineer",
                "Build scalable Java Spring Boot REST APIs with Hibernate, SQL, and distributed systems.",
                List.of("Java", "SQL")
        );
        Job hardwareJob = createJob(
                2L,
                "VLSI RTL Verification Engineer",
                "Design digital FPGA circuits using Verilog, SystemVerilog, and hardware simulation tools.",
                List.of("Java", "SQL")
        );

        // Both jobs have identical deterministic ruleScore (70.0)
        HybridMatchResult backendResult = hybridEngine.fuseScore(
                70.0, studentVec, student, pref, skills, backendJob,
                List.of("Java", "SQL"), List.of(), List.of()
        );
        HybridMatchResult hardwareResult = hybridEngine.fuseScore(
                70.0, studentVec, student, pref, skills, hardwareJob,
                List.of("Java", "SQL"), List.of(), List.of()
        );

        assertEquals(HybridJobMatchingEngine.STRATEGY_HYBRID, backendResult.matchingStrategy());
        assertEquals(70.0, backendResult.ruleScore(), 0.01);
        assertTrue(
                backendResult.semanticScore() > hardwareResult.semanticScore() + 15.0,
                "Expected backend semanticScore (" + backendResult.semanticScore()
                        + ") to clearly beat hardware job (" + hardwareResult.semanticScore() + ")"
        );
        assertTrue(backendResult.hybridScore() > hardwareResult.hybridScore());

        // Verify exact 75/25 fusion formula
        double expectedHybrid = Math.round(((0.75 * 70.0) + (0.25 * backendResult.semanticScore())) * 10.0) / 10.0;
        assertEquals(expectedHybrid, backendResult.hybridScore(), 0.15);
        assertFalse(backendResult.matchHighlights().isEmpty());
    }

    @Test
    void fuseScore_fallsBackGracefullyWhenStudentVectorEmpty() {
        Job job = createJob(1L, "Software Engineer", "Build web apps", List.of("Java"));

        HybridMatchResult result = hybridEngine.fuseScore(
                82.5, new float[0], null, null, List.of(), job,
                List.of("Java"), List.of(), List.of()
        );

        assertEquals(HybridJobMatchingEngine.STRATEGY_DETERMINISTIC, result.matchingStrategy());
        assertEquals(82.5, result.hybridScore(), 0.01);
        assertEquals(82.5, result.ruleScore(), 0.01);
        assertEquals(0.0, result.semanticScore(), 0.01);
    }

    private UserSkill userSkill(String name) {
        Skill skill = new Skill();
        skill.setName(name);
        UserSkill us = new UserSkill();
        us.setSkill(skill);
        return us;
    }

    private Job createJob(Long id, String title, String description, List<String> skillNames) {
        Company company = new Company();
        company.setName("Placelyt Labs");

        Job job = new Job();
        job.setId(id);
        job.setTitle(title);
        job.setDescription(description);
        job.setCompany(company);
        job.setWorkMode(WorkMode.REMOTE);
        job.setEmploymentType(EmploymentType.FULL_TIME);

        List<JobRequiredSkill> reqs = skillNames.stream().map(name -> {
            Skill s = new Skill();
            s.setName(name);
            JobRequiredSkill jrs = new JobRequiredSkill();
            jrs.setJob(job);
            jrs.setSkill(s);
            return jrs;
        }).toList();
        job.setRequiredSkills(reqs);

        return job;
    }
}
