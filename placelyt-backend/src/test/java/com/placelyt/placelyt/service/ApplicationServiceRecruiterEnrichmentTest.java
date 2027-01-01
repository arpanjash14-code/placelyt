package com.placelyt.placelyt.service;

import com.placelyt.placelyt.dto.ApplicationResponse;
import com.placelyt.placelyt.entity.Application;
import com.placelyt.placelyt.entity.ApplicationStatus;
import com.placelyt.placelyt.entity.Company;
import com.placelyt.placelyt.entity.Job;
import com.placelyt.placelyt.entity.Preference;
import com.placelyt.placelyt.entity.RecruiterApprovalStatus;
import com.placelyt.placelyt.entity.Skill;
import com.placelyt.placelyt.entity.StudentProfile;
import com.placelyt.placelyt.entity.User;
import com.placelyt.placelyt.entity.UserSkill;
import com.placelyt.placelyt.matching.JobMatchingEngine;
import com.placelyt.placelyt.repository.ApplicationRepository;
import com.placelyt.placelyt.repository.JobRepository;
import com.placelyt.placelyt.repository.PreferenceRepository;
import com.placelyt.placelyt.repository.StudentProfileRepository;
import com.placelyt.placelyt.repository.UserSkillRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ApplicationServiceRecruiterEnrichmentTest {

    @Mock
    private ApplicationRepository applicationRepository;
    @Mock
    private JobRepository jobRepository;
    @Mock
    private EligibilityService eligibilityService;
    @Mock
    private AuthenticatedUserService authenticatedUserService;
    @Mock
    private StudentProfileRepository studentProfileRepository;
    @Mock
    private UserSkillRepository userSkillRepository;
    @Mock
    private PreferenceRepository preferenceRepository;
    @Mock
    private JobMatchingEngine jobMatchingEngine;
    @Mock
    private StudentVerificationService studentVerificationService;

    private ApplicationService applicationService;
    private User recruiter;
    private Company company;
    private Job job;
    private User student;
    private Application application;

    @BeforeEach
    void setUp() {
        applicationService = new ApplicationService(
                applicationRepository,
                jobRepository,
                eligibilityService,
                authenticatedUserService
        );
        applicationService.setStudentProfileRepository(studentProfileRepository);
        applicationService.setUserSkillRepository(userSkillRepository);
        applicationService.setPreferenceRepository(preferenceRepository);
        applicationService.setJobMatchingEngine(jobMatchingEngine);
        applicationService.setStudentVerificationService(studentVerificationService);

        company = new Company();
        company.setId(10L);
        company.setName("Acme Corp");

        recruiter = new User();
        recruiter.setId(1L);
        recruiter.setName("Hiring Lead");
        recruiter.setEmail("hr@acme.com");
        recruiter.setRole("RECRUITER");
        recruiter.setEmailVerified(true);
        recruiter.setApprovalStatus(RecruiterApprovalStatus.APPROVED);
        recruiter.setCompany(company);

        job = new Job();
        job.setId(100L);
        job.setCompany(company);
        job.setTitle("Backend Engineer Intern");

        student = new User();
        student.setId(42L);
        student.setName("Arpan Jash");
        student.setEmail("arpan@college.edu");
        student.setRole("STUDENT");

        application = new Application();
        application.setId(500L);
        application.setUser(student);
        application.setJob(job);
        application.setAppliedAt(LocalDateTime.now());
        application.setStatus(ApplicationStatus.APPLIED);
        application.setResumeUrl("/api/documents/application-resume?key=user-42%2Fresume.pdf");
        application.setCoverLetter("Excited to build backend services.");
        application.setPortfolioUrl("https://github.com/arpan");
    }

    @Test
    void getApplicationsForCompanyEnrichesCandidateProfileSkillsVerifiedAndMatchScore() {
        StudentProfile profile = new StudentProfile();
        profile.setUser(student);
        profile.setFullName("Arpan Jash");
        profile.setCollege("Techno Main Salt Lake");
        profile.setDegree("B.Tech");
        profile.setBranch("ECE");
        profile.setCgpa(8.7);
        profile.setGraduationYear(2027);

        Skill javaSkill = new Skill();
        javaSkill.setId(1L);
        javaSkill.setName("Java");
        UserSkill userJava = new UserSkill();
        userJava.setUser(student);
        userJava.setSkill(javaSkill);

        Skill springSkill = new Skill();
        springSkill.setId(2L);
        springSkill.setName("Spring Boot");
        UserSkill userSpring = new UserSkill();
        userSpring.setUser(student);
        userSpring.setSkill(springSkill);

        Preference pref = new Preference();

        when(authenticatedUserService.getCurrentUser()).thenReturn(recruiter);
        when(applicationRepository.findByJob_Company_Id(10L)).thenReturn(List.of(application));
        when(studentProfileRepository.findByUserId(42L)).thenReturn(Optional.of(profile));
        when(userSkillRepository.findByUserId(42L)).thenReturn(List.of(userJava, userSpring));
        when(preferenceRepository.findByUserId(42L)).thenReturn(Optional.of(pref));
        when(studentVerificationService.isUserVerified(42L)).thenReturn(true);
        when(jobMatchingEngine.calculateMatchScore(profile, pref, List.of(userJava, userSpring), job))
                .thenReturn(84.6);

        List<ApplicationResponse> results = applicationService.getApplicationsForCompany();

        assertEquals(1, results.size());
        ApplicationResponse dto = results.get(0);
        assertEquals("Arpan Jash", dto.getStudentName());
        assertEquals("arpan@college.edu", dto.getStudentEmail());
        assertEquals("Techno Main Salt Lake", dto.getStudentCollege());
        assertEquals("B.Tech", dto.getStudentDegree());
        assertEquals("ECE", dto.getStudentBranch());
        assertEquals(8.7, dto.getStudentCgpa());
        assertEquals(2027, dto.getStudentGraduationYear());
        assertEquals(Boolean.TRUE, dto.getStudentVerified());
        assertEquals(List.of("Java", "Spring Boot"), dto.getStudentSkills());
        assertEquals(85, dto.getMatchPercentage());
    }

    @Test
    void updateStatusPreservesEnrichedApplicantFieldsWhenProfileIsMissing() {
        when(authenticatedUserService.getCurrentUser()).thenReturn(recruiter);
        when(applicationRepository.findById(500L)).thenReturn(Optional.of(application));
        when(applicationRepository.save(any(Application.class))).thenAnswer(inv -> inv.getArgument(0));
        when(studentProfileRepository.findByUserId(42L)).thenReturn(Optional.empty());
        when(userSkillRepository.findByUserId(42L)).thenReturn(List.of());
        when(preferenceRepository.findByUserId(42L)).thenReturn(Optional.empty());
        when(studentVerificationService.isUserVerified(42L)).thenReturn(false);
        when(jobMatchingEngine.calculateMatchScore(null, null, List.of(), job)).thenReturn(40.0);

        ApplicationResponse updated = applicationService.updateStatus(500L, ApplicationStatus.UNDER_REVIEW);

        assertEquals(ApplicationStatus.UNDER_REVIEW, updated.getStatus());
        assertEquals("Arpan Jash", updated.getStudentName());
        assertEquals("arpan@college.edu", updated.getStudentEmail());
        assertNull(updated.getStudentCgpa());
        assertEquals(Boolean.FALSE, updated.getStudentVerified());
        assertEquals(40, updated.getMatchPercentage());
    }
}
