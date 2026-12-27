package com.placelyt.placelyt.service;

import com.placelyt.placelyt.dto.CareerPathResponse;
import com.placelyt.placelyt.dto.ProgressSnapshotResponse;
import com.placelyt.placelyt.entity.ProgressSnapshot;
import com.placelyt.placelyt.entity.StudentProfile;
import com.placelyt.placelyt.entity.User;
import com.placelyt.placelyt.repository.ApplicationRepository;
import com.placelyt.placelyt.repository.ProgressSnapshotRepository;
import com.placelyt.placelyt.repository.SavedJobRepository;
import com.placelyt.placelyt.repository.StudentProfileRepository;
import com.placelyt.placelyt.repository.UserSkillRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class ProgressTrackingService {

    private final ProgressSnapshotRepository progressSnapshotRepository;
    private final StudentProfileRepository studentProfileRepository;
    private final UserSkillRepository userSkillRepository;
    private final ApplicationRepository applicationRepository;
    private final SavedJobRepository savedJobRepository;
    private final CareerPathService careerPathService;
    private final AuthenticatedUserService authenticatedUserService;
    private final String demoEmail;

    public ProgressTrackingService(
            ProgressSnapshotRepository progressSnapshotRepository,
            StudentProfileRepository studentProfileRepository,
            UserSkillRepository userSkillRepository,
            ApplicationRepository applicationRepository,
            SavedJobRepository savedJobRepository,
            CareerPathService careerPathService,
            AuthenticatedUserService authenticatedUserService,
            @Value("${app.demo.email:demo@placelyt.dev}") String demoEmail) {
        this.progressSnapshotRepository = progressSnapshotRepository;
        this.studentProfileRepository = studentProfileRepository;
        this.userSkillRepository = userSkillRepository;
        this.applicationRepository = applicationRepository;
        this.savedJobRepository = savedJobRepository;
        this.careerPathService = careerPathService;
        this.authenticatedUserService = authenticatedUserService;
        this.demoEmail = demoEmail;
    }

    @Transactional
    public ProgressSnapshotResponse captureTodaySnapshot() {
        User student = requireCurrentStudent();
        ProgressSnapshot saved = upsertTodaySnapshot(student);
        return toResponse(saved);
    }

    @Transactional
    public List<ProgressSnapshotResponse> getProgressHistory() {
        User student = requireCurrentStudent();

        if (demoEmail != null
                && demoEmail.equalsIgnoreCase(student.getEmail())
                && progressSnapshotRepository.countByUserId(student.getId()) == 0) {
            seedDemoHistory(student);
        }

        upsertTodaySnapshot(student);

        return progressSnapshotRepository
                .findByUserIdOrderBySnapshotDateAsc(student.getId())
                .stream()
                .map(this::toResponse)
                .collect(Collectors.toList());
    }

    private ProgressSnapshot upsertTodaySnapshot(User student) {
        Long userId = student.getId();
        LocalDate today = LocalDate.now();

        Optional<StudentProfile> profileOpt = studentProfileRepository.findByUserId(userId);
        double profileCompleteness = profileOpt
                .map(this::calculateProfileCompleteness)
                .orElse(0.0);

        double averageReadiness = 0.0;
        if (profileOpt.isPresent()) {
            List<CareerPathResponse> paths = careerPathService.getCareerPaths(userId);
            if (!paths.isEmpty()) {
                double sum = paths.stream()
                        .mapToDouble(CareerPathResponse::getReadinessScore)
                        .sum();
                averageReadiness = roundOneDecimal(sum / paths.size());
            }
        }

        int skillsCount = userSkillRepository.findByUserId(userId).size();
        int applicationsCount = applicationRepository.findByUserId(userId).size();
        int savedJobsCount = savedJobRepository.findByUserIdOrderBySavedAtDesc(userId).size();

        ProgressSnapshot snapshot = progressSnapshotRepository
                .findByUserIdAndSnapshotDate(userId, today)
                .orElseGet(() -> {
                    ProgressSnapshot created = new ProgressSnapshot();
                    created.setUser(student);
                    created.setSnapshotDate(today);
                    return created;
                });

        snapshot.setProfileCompleteness(profileCompleteness);
        snapshot.setAverageCareerReadiness(averageReadiness);
        snapshot.setSkillsCount(skillsCount);
        snapshot.setApplicationsCount(applicationsCount);
        snapshot.setSavedJobsCount(savedJobsCount);
        snapshot.setUpdatedAt(LocalDateTime.now());

        return progressSnapshotRepository.save(snapshot);
    }

    private void seedDemoHistory(User demoUser) {
        LocalDate today = LocalDate.now();
        int[] daysAgo = {28, 21, 14, 7};
        double[] completeness = {57.1, 71.4, 85.7, 100.0};
        double[] readiness = {42.0, 54.5, 66.0, 76.5};
        int[] skills = {3, 5, 7, 8};
        int[] apps = {0, 1, 2, 3};
        int[] saved = {1, 2, 3, 2};

        for (int i = 0; i < daysAgo.length; i++) {
            ProgressSnapshot historical = new ProgressSnapshot();
            historical.setUser(demoUser);
            historical.setSnapshotDate(today.minusDays(daysAgo[i]));
            historical.setProfileCompleteness(completeness[i]);
            historical.setAverageCareerReadiness(readiness[i]);
            historical.setSkillsCount(skills[i]);
            historical.setApplicationsCount(apps[i]);
            historical.setSavedJobsCount(saved[i]);
            historical.setUpdatedAt(LocalDateTime.now().minusDays(daysAgo[i]));
            progressSnapshotRepository.save(historical);
        }
    }

    private double calculateProfileCompleteness(StudentProfile profile) {
        int filled = 0;
        int total = 7;

        if (isNonBlank(profile.getFullName())) filled++;
        if (isNonBlank(profile.getCollege())) filled++;
        if (isNonBlank(profile.getDegree())) filled++;
        if (isNonBlank(profile.getBranch())) filled++;
        if (profile.getGraduationYear() != null) filled++;
        if (profile.getCgpa() != null) filled++;
        if (isNonBlank(profile.getLocation())) filled++;

        return roundOneDecimal((filled * 100.0) / total);
    }

    private boolean isNonBlank(String value) {
        return value != null && !value.trim().isEmpty();
    }

    private double roundOneDecimal(double value) {
        return Math.round(value * 10.0) / 10.0;
    }

    private User requireCurrentStudent() {
        User currentUser = authenticatedUserService.getCurrentUser();
        String role = currentUser.getRole();

        if (role == null || !"STUDENT".equalsIgnoreCase(role.replace("ROLE_", ""))) {
            throw new AccessDeniedException("Only students can view progress history");
        }

        return currentUser;
    }

    private ProgressSnapshotResponse toResponse(ProgressSnapshot snapshot) {
        return new ProgressSnapshotResponse(
                snapshot.getId(),
                snapshot.getSnapshotDate(),
                snapshot.getProfileCompleteness(),
                snapshot.getAverageCareerReadiness(),
                snapshot.getSkillsCount(),
                snapshot.getApplicationsCount(),
                snapshot.getSavedJobsCount()
        );
    }
}