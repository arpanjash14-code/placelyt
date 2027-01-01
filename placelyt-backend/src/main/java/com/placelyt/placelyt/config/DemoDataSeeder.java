package com.placelyt.placelyt.config;

import com.placelyt.placelyt.entity.*;
import com.placelyt.placelyt.repository.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;

@Component
public class DemoDataSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DemoDataSeeder.class);

    private final boolean demoEnabled;
    private final String demoEmail;
    private final String recruiterDemoEmail;

    private final UserRepository userRepository;
    private final StudentProfileRepository studentProfileRepository;
    private final EducationRepository educationRepository;
    private final ExperienceRepository experienceRepository;
    private final PreferenceRepository preferenceRepository;
    private final SkillRepository skillRepository;
    private final UserSkillRepository userSkillRepository;
    private final CareerPathRepository careerPathRepository;
    private final CareerPathSkillRepository careerPathSkillRepository;
    private final CompanyRepository companyRepository;
    private final JobRepository jobRepository;
    private final ApplicationRepository applicationRepository;
    private final PasswordEncoder passwordEncoder;

    public DemoDataSeeder(
            @Value("${app.demo.enabled:true}") boolean demoEnabled,
            @Value("${app.demo.email:demo@placelyt.dev}") String demoEmail,
            @Value("${app.demo.recruiter-email:recruiter-demo@placelyt.dev}") String recruiterDemoEmail,
            UserRepository userRepository,
            StudentProfileRepository studentProfileRepository,
            EducationRepository educationRepository,
            ExperienceRepository experienceRepository,
            PreferenceRepository preferenceRepository,
            SkillRepository skillRepository,
            UserSkillRepository userSkillRepository,
            CareerPathRepository careerPathRepository,
            CareerPathSkillRepository careerPathSkillRepository,
            CompanyRepository companyRepository,
            JobRepository jobRepository,
            ApplicationRepository applicationRepository,
            PasswordEncoder passwordEncoder
    ) {
        this.demoEnabled = demoEnabled;
        this.demoEmail = demoEmail;
        this.recruiterDemoEmail = recruiterDemoEmail;
        this.userRepository = userRepository;
        this.studentProfileRepository = studentProfileRepository;
        this.educationRepository = educationRepository;
        this.experienceRepository = experienceRepository;
        this.preferenceRepository = preferenceRepository;
        this.skillRepository = skillRepository;
        this.userSkillRepository = userSkillRepository;
        this.careerPathRepository = careerPathRepository;
        this.careerPathSkillRepository = careerPathSkillRepository;
        this.companyRepository = companyRepository;
        this.jobRepository = jobRepository;
        this.applicationRepository = applicationRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (!demoEnabled) {
            return;
        }

        if (userRepository.findByEmail(demoEmail).isEmpty()) {
            seedStudentDemo();
        }

        seedRecruiterDemoIfMissing();
    }

    private void seedStudentDemo() {
        log.info("Seeding Placelyt demo student account ({})...", demoEmail);

        // 1. Demo student user (random password — logged in via POST /api/auth/demo)
        User demoUser = new User();
        demoUser.setName("Aarav Sharma");
        demoUser.setEmail(demoEmail);
        demoUser.setPassword(passwordEncoder.encode(UUID.randomUUID().toString()));
        demoUser.setRole("STUDENT");
        demoUser.setEmailVerified(true);
        demoUser = userRepository.save(demoUser);

        // 2. Student profile
        StudentProfile profile = new StudentProfile();
        profile.setUser(demoUser);
        profile.setFullName("Aarav Sharma");
        profile.setCollege("National Institute of Engineering");
        profile.setDegree("B.Tech");
        profile.setBranch("Computer Science");
        profile.setGraduationYear(2027);
        profile.setCgpa(8.6);
        profile.setLocation("Bengaluru, India");
        studentProfileRepository.save(profile);

        // 3. Education
        Education edu = new Education();
        edu.setUser(demoUser);
        edu.setInstitution("National Institute of Engineering");
        edu.setDegree("B.Tech");
        edu.setFieldOfStudy("Computer Science & Engineering");
        edu.setStartYear(2023);
        edu.setEndYear(2027);
        edu.setCgpa(8.6);
        educationRepository.save(edu);

        // 4. Experience
        Experience exp = new Experience();
        exp.setUser(demoUser);
        exp.setCompanyName("CloudForge Labs");
        exp.setJobTitle("Backend Engineering Intern");
        exp.setEmploymentType("INTERNSHIP");
        exp.setStartDate(LocalDate.of(2026, 5, 1));
        exp.setEndDate(LocalDate.of(2026, 7, 31));
        exp.setCurrentlyWorking(false);
        exp.setDescription("Built REST APIs with Spring Boot and MySQL, improving query latency by 28%.");
        experienceRepository.save(exp);

        // 5. Preferences
        Preference pref = new Preference();
        pref.setUser(demoUser);
        pref.setPreferredRole("Backend Developer");
        pref.setPreferredLocation("Bengaluru");
        pref.setEmploymentType("FULL_TIME");
        pref.setWorkMode("HYBRID");
        pref.setMinimumSalary(800000.0);
        pref.setMaximumSalary(1800000.0);
        pref.setWillingToRelocate(true);
        preferenceRepository.save(pref);

        // 6. Core skills (reuses existing skills if already present)
        Map<String, Skill> skills = new LinkedHashMap<>();
        skills.put("Java", getOrCreateSkill("Java", "Backend"));
        skills.put("Spring Boot", getOrCreateSkill("Spring Boot", "Backend"));
        skills.put("SQL", getOrCreateSkill("SQL", "Database"));
        skills.put("React", getOrCreateSkill("React", "Frontend"));
        skills.put("TypeScript", getOrCreateSkill("TypeScript", "Frontend"));
        skills.put("Git", getOrCreateSkill("Git", "Tools"));
        skills.put("Docker", getOrCreateSkill("Docker", "DevOps"));
        skills.put("REST APIs", getOrCreateSkill("REST APIs", "Backend"));
        skills.put("Kubernetes", getOrCreateSkill("Kubernetes", "DevOps"));
        skills.put("System Design", getOrCreateSkill("System Design", "Architecture"));
        skills.put("Python", getOrCreateSkill("Python", "Backend"));
        skills.put("AWS", getOrCreateSkill("AWS", "Cloud"));

        // Attach 8 skills to the demo student (leaving 4 gaps so Readiness & AI Roadmap have real gaps to highlight)
        attachUserSkill(demoUser, skills.get("Java"), "ADVANCED", 2.0);
        attachUserSkill(demoUser, skills.get("Spring Boot"), "INTERMEDIATE", 1.5);
        attachUserSkill(demoUser, skills.get("SQL"), "INTERMEDIATE", 1.5);
        attachUserSkill(demoUser, skills.get("React"), "INTERMEDIATE", 1.0);
        attachUserSkill(demoUser, skills.get("TypeScript"), "INTERMEDIATE", 1.0);
        attachUserSkill(demoUser, skills.get("Git"), "ADVANCED", 2.0);
        attachUserSkill(demoUser, skills.get("Docker"), "BEGINNER", 0.5);
        attachUserSkill(demoUser, skills.get("REST APIs"), "INTERMEDIATE", 1.5);

        // 7. Career paths
        ensureCareerPath(
                "Backend Developer",
                "Design scalable APIs, relational data models, and production services.",
                List.of(skills.get("Java"), skills.get("Spring Boot"), skills.get("SQL"),
                        skills.get("REST APIs"), skills.get("Docker"), skills.get("System Design"))
        );
        ensureCareerPath(
                "Full Stack Developer",
                "Build end-to-end web applications across React/TypeScript frontends and Spring backends.",
                List.of(skills.get("React"), skills.get("TypeScript"), skills.get("Java"),
                        skills.get("Spring Boot"), skills.get("SQL"), skills.get("Git"))
        );
        ensureCareerPath(
                "Cloud & DevOps Engineer",
                "Automate deployments, container orchestration, and cloud infrastructure.",
                List.of(skills.get("Docker"), skills.get("Kubernetes"), skills.get("AWS"),
                        skills.get("Python"), skills.get("Git"))
        );

        // 8. Sample companies & open jobs
        Company nova = getOrCreateCompany(
                "NovaStack Systems", "SaaS & Developer Tools",
                "https://novastack.example.com", "Bengaluru", "200-500", 2019
        );
        Company finpulse = getOrCreateCompany(
                "FinPulse Technologies", "FinTech",
                "https://finpulse.example.com", "Hyderabad", "500-1000", 2017
        );
        Company orbit = getOrCreateCompany(
                "OrbitCloud AI", "Cloud & AI",
                "https://orbitcloud.example.com", "Remote", "50-200", 2021
        );

        Job job1 = ensureJob(nova, "Software Engineer — Backend",
                "Build high-throughput Java & Spring Boot microservices for placement analytics.",
                EmploymentType.FULL_TIME, WorkMode.HYBRID, "Bengaluru",
                1000000.0, 1500000.0, 7.5, 0.0, "B.Tech", 2027,
                List.of("Computer Science", "Information Technology"),
                List.of(skills.get("Java"), skills.get("Spring Boot"), skills.get("SQL"), skills.get("REST APIs"))
        );
        Job job2 = ensureJob(finpulse, "Full Stack Engineer (New Grad)",
                "Own customer-facing React/TypeScript workflows and Spring Boot payment APIs.",
                EmploymentType.FULL_TIME, WorkMode.HYBRID, "Hyderabad",
                900000.0, 1400000.0, 7.0, 0.0, "B.Tech", 2027,
                List.of("Computer Science", "Information Technology", "Electronics"),
                List.of(skills.get("React"), skills.get("TypeScript"), skills.get("Java"), skills.get("SQL"))
        );
        Job job3 = ensureJob(orbit, "Cloud Platform Intern",
                "Work on containerized services, CI/CD pipelines, and observability tooling.",
                EmploymentType.INTERNSHIP, WorkMode.REMOTE, "Remote",
                45000.0, 60000.0, 7.5, 0.0, "B.Tech", 2027,
                List.of("Computer Science", "Information Technology"),
                List.of(skills.get("Docker"), skills.get("Kubernetes"), skills.get("AWS"), skills.get("Python"))
        );
        Job job4 = ensureJob(nova, "Associate Product Engineer",
                "Collaborate across frontend and backend teams to ship rapid product milestones.",
                EmploymentType.FULL_TIME, WorkMode.ONSITE, "Bengaluru",
                850000.0, 1200000.0, 7.0, 0.0, "B.Tech", 2027,
                List.of("Computer Science", "Information Technology"),
                List.of(skills.get("React"), skills.get("REST APIs"), skills.get("Git"))
        );

        // 9. Demo applications across statuses (powers the Dashboard Pipeline chart)
        createApplicationIfMissing(demoUser, job1, ApplicationStatus.INTERVIEW, 6,
                "Cleared technical screening; system design round scheduled next week.");
        createApplicationIfMissing(demoUser, job2, ApplicationStatus.SHORTLISTED, 4,
                "Online assessment passed with 92% score.");
        createApplicationIfMissing(demoUser, job3, ApplicationStatus.APPLIED, 2,
                "Submitted resume with Docker and Spring Boot project highlights.");
        createApplicationIfMissing(demoUser, job4, ApplicationStatus.OFFERED, 10,
                "Received campus pre-placement offer.");

        log.info("Demo student account seeded successfully.");
    }

    private void seedRecruiterDemoIfMissing() {
        if (userRepository.findByEmail(recruiterDemoEmail).isPresent()) {
            return;
        }

        Company nova = getOrCreateCompany(
                "NovaStack Systems", "SaaS & Developer Tools",
                "https://novastack.example.com", "Bengaluru", "200-500", 2019
        );

        User recruiterDemo = new User();
        recruiterDemo.setName("Meera Nair");
        recruiterDemo.setEmail(recruiterDemoEmail);
        recruiterDemo.setPassword(passwordEncoder.encode(UUID.randomUUID().toString()));
        recruiterDemo.setRole("RECRUITER");
        recruiterDemo.setEmailVerified(true);
        recruiterDemo.setEmailVerifiedAt(LocalDateTime.now());
        recruiterDemo.setApprovalStatus(RecruiterApprovalStatus.APPROVED);
        recruiterDemo.setReviewedAt(LocalDateTime.now());
        recruiterDemo.setCompany(nova);
        userRepository.save(recruiterDemo);

        log.info("Seeded Placelyt demo recruiter account ({}) for {}.", recruiterDemoEmail, nova.getName());
    }

    private Skill getOrCreateSkill(String name, String category) {
        return skillRepository.findByName(name).orElseGet(() -> {
            Skill s = new Skill();
            s.setName(name);
            s.setCategory(category);
            return skillRepository.save(s);
        });
    }

    private void attachUserSkill(User user, Skill skill, String proficiency, double years) {
        if (userSkillRepository.findByUserIdAndSkillId(user.getId(), skill.getId()).isPresent()) {
            return;
        }
        UserSkill us = new UserSkill();
        us.setUser(user);
        us.setSkill(skill);
        us.setProficiency(proficiency);
        us.setYearsOfExperience(years);
        userSkillRepository.save(us);
    }

    private void ensureCareerPath(String name, String description, List<Skill> requiredSkills) {
        CareerPath cp = careerPathRepository.findByNameIgnoreCase(name).orElseGet(() -> {
            CareerPath created = new CareerPath();
            created.setName(name);
            created.setDescription(description);
            return careerPathRepository.save(created);
        });

        if (careerPathSkillRepository.findByCareerPathId(cp.getId()).isEmpty()) {
            for (Skill skill : requiredSkills) {
                CareerPathSkill cps = new CareerPathSkill();
                cps.setCareerPath(cp);
                cps.setSkill(skill);
                careerPathSkillRepository.save(cps);
            }
        }
    }

    private Company getOrCreateCompany(
            String name, String industry, String website,
            String location, String size, int foundedYear
    ) {
        return companyRepository.findByName(name).orElseGet(() -> {
            Company c = new Company();
            c.setName(name);
            c.setIndustry(industry);
            c.setWebsite(website);
            c.setLocation(location);
            c.setCompanySize(size);
            c.setFoundedYear(foundedYear);
            c.setDescription(name + " — " + industry + " company hiring campus graduates.");
            return companyRepository.save(c);
        });
    }

    private Job ensureJob(
            Company company, String title, String description,
            EmploymentType employmentType, WorkMode workMode, String location,
            double minSal, double maxSal, double minCgpa, double minExp,
            String degree, int gradYear, List<String> branches, List<Skill> reqSkills
    ) {
        return jobRepository.findByCompanyId(company.getId()).stream()
                .filter(j -> title.equalsIgnoreCase(j.getTitle()))
                .findFirst()
                .orElseGet(() -> {
                    Job job = new Job();
                    job.setCompany(company);
                    job.setTitle(title);
                    job.setDescription(description);
                    job.setEmploymentType(employmentType);
                    job.setWorkMode(workMode);
                    job.setLocation(location);
                    job.setMinimumSalary(minSal);
                    job.setMaximumSalary(maxSal);
                    job.setMinimumCgpa(minCgpa);
                    job.setMinimumYearsOfExperience(minExp);
                    job.setRequiredDegree(degree);
                    job.setEligibleGraduationYear(gradYear);
                    job.setApplicationDeadline(LocalDate.now().plusDays(45));
                    job.setStatus(JobStatus.OPEN);

                    for (String branch : branches) {
                        JobEligibleBranch jeb = new JobEligibleBranch();
                        jeb.setJob(job);
                        jeb.setBranch(branch);
                        job.getEligibleBranches().add(jeb);
                    }
                    for (Skill skill : reqSkills) {
                        JobRequiredSkill jrs = new JobRequiredSkill();
                        jrs.setJob(job);
                        jrs.setSkill(skill);
                        job.getRequiredSkills().add(jrs);
                    }
                    return jobRepository.save(job);
                });
    }

    private void createApplicationIfMissing(
            User user, Job job, ApplicationStatus status, int daysAgo, String notes
    ) {
        if (applicationRepository.findByUserIdAndJobId(user.getId(), job.getId()).isPresent()) {
            return;
        }
        Application app = new Application();
        app.setUser(user);
        app.setJob(job);
        app.setStatus(status);
        app.setAppliedAt(LocalDateTime.now().minusDays(daysAgo));
        app.setNotes(notes);
        applicationRepository.save(app);
    }
}