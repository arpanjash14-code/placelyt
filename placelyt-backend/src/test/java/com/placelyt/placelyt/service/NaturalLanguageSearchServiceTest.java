package com.placelyt.placelyt.service;

import com.placelyt.placelyt.ai.embedding.DeterministicLocalEmbeddingProvider;
import com.placelyt.placelyt.ai.embedding.EmbeddingProperties;
import com.placelyt.placelyt.ai.embedding.EmbeddingService;
import com.placelyt.placelyt.ai.embedding.OpenRouterEmbeddingProvider;
import com.placelyt.placelyt.dto.JobResponse;
import com.placelyt.placelyt.dto.NaturalLanguageJobSearchResponse;
import com.placelyt.placelyt.dto.ParsedJobSearchFilters;
import com.placelyt.placelyt.entity.EmploymentType;
import com.placelyt.placelyt.entity.JobStatus;
import com.placelyt.placelyt.entity.WorkMode;
import com.placelyt.placelyt.matching.SkillTaxonomyService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class NaturalLanguageSearchServiceTest {

    @Mock
    private JobService jobService;
    @Mock
    private OpenRouterEmbeddingProvider remoteEmbeddingProvider;

    private NaturalLanguageSearchService service;

    @BeforeEach
    void setUp() {
        SkillTaxonomyService taxonomy = new SkillTaxonomyService();
        EmbeddingProperties props = new EmbeddingProperties();
        props.setProvider("local");
        DeterministicLocalEmbeddingProvider localProvider =
                new DeterministicLocalEmbeddingProvider(props, taxonomy);
        EmbeddingService embeddingService =
                new EmbeddingService(props, remoteEmbeddingProvider, localProvider);

        service = new NaturalLanguageSearchService(jobService, taxonomy, embeddingService);
    }

    @Test
    void parsesMultiSlotNaturalLanguageQueryIntoStructuredFilters() {
        ParsedJobSearchFilters parsed = service.parseQuery(
                "remote Java SpringBoot backend internships in Bengaluru paying above 50k for 2027 batch"
        );

        assertEquals(WorkMode.REMOTE, parsed.getWorkMode());
        assertEquals(EmploymentType.INTERNSHIP, parsed.getEmploymentType());
        assertEquals("Bangalore", parsed.getLocation());
        assertEquals(50_000.0, parsed.getMinSalary());
        assertEquals(2027, parsed.getGraduationYear());
        assertTrue(parsed.getSkills().contains("Java"));
        assertTrue(parsed.getSkills().contains("Spring Boot"));
        assertTrue(parsed.getRoleKeywords().contains("backend"));
    }

    @Test
    void parsesLpaSalaryFormatCorrectly() {
        ParsedJobSearchFilters parsed = service.parseQuery(
                "hybrid full-time React roles in Hyderabad above 12 LPA"
        );

        assertEquals(WorkMode.HYBRID, parsed.getWorkMode());
        assertEquals(EmploymentType.FULL_TIME, parsed.getEmploymentType());
        assertEquals("Hyderabad", parsed.getLocation());
        assertEquals(1_200_000.0, parsed.getMinSalary());
        assertTrue(parsed.getSkills().contains("React"));
    }

    @Test
    void ranksMatchingBackendJavaInternshipAboveUnrelatedRoles() {
        JobResponse javaIntern = makeJob(
                1L, "Backend Developer Intern", "Microsoft",
                EmploymentType.INTERNSHIP, WorkMode.REMOTE, "Bangalore",
                60_000.0, 80_000.0, 2027,
                List.of("Java", "Spring Boot", "MySQL"),
                "Build scalable backend REST APIs in Java and Spring Boot."
        );
        JobResponse frontendIntern = makeJob(
                2L, "Frontend UI Intern", "DesignCo",
                EmploymentType.INTERNSHIP, WorkMode.REMOTE, "Bangalore",
                55_000.0, 70_000.0, 2027,
                List.of("React", "TypeScript", "CSS"),
                "Build responsive UI dashboards in React."
        );
        JobResponse onsiteFullTime = makeJob(
                3L, "Senior Java Engineer", "BankCorp",
                EmploymentType.FULL_TIME, WorkMode.ONSITE, "Mumbai",
                1_500_000.0, 2_000_000.0, 2026,
                List.of("Java", "Spring Boot"),
                "Enterprise Java microservices."
        );

        when(jobService.getAllJobs()).thenReturn(List.of(frontendIntern, onsiteFullTime, javaIntern));

        NaturalLanguageJobSearchResponse res = service.search(
                "remote Java Spring Boot internships in Bangalore", 10
        );

        assertFalse(res.isRelaxedMatch());
        assertEquals(2, res.getTotalMatches());
        assertEquals(1L, res.getResults().get(0).getId());
    }

    @Test
    void gracefullyRelaxesWhenStrictLocationYieldsZeroExactMatches() {
        JobResponse hyderabadJob = makeJob(
                10L, "Java Backend Intern", "NovaStack",
                EmploymentType.INTERNSHIP, WorkMode.REMOTE, "Hyderabad",
                50_000.0, 60_000.0, 2027,
                List.of("Java", "Spring Boot"),
                "Remote backend internship."
        );

        when(jobService.getAllJobs()).thenReturn(List.of(hyderabadJob));

        NaturalLanguageJobSearchResponse res = service.search(
                "remote Java internships in Kolkata", 10
        );

        assertTrue(res.isRelaxedMatch());
        assertEquals(1, res.getTotalMatches());
        assertEquals(10L, res.getResults().get(0).getId());
        assertTrue(res.getExplanation().toLowerCase().contains("closest"));
    }

    private JobResponse makeJob(
            Long id,
            String title,
            String companyName,
            EmploymentType employmentType,
            WorkMode workMode,
            String location,
            Double minSal,
            Double maxSal,
            Integer gradYear,
            List<String> skills,
            String desc) {
        return new JobResponse(
                id,
                100L + id,
                companyName,
                title,
                desc,
                employmentType,
                workMode,
                location,
                minSal,
                maxSal,
                7.0,
                "B.Tech",
                gradYear,
                List.of("CSE", "ECE"),
                skills,
                LocalDate.now().plusDays(30),
                JobStatus.OPEN
        );
    }
}
