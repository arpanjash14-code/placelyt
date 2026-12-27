package com.placelyt.placelyt.service;

import com.placelyt.placelyt.dto.SavedJobResponse;
import com.placelyt.placelyt.entity.Job;
import com.placelyt.placelyt.entity.SavedJob;
import com.placelyt.placelyt.entity.User;
import com.placelyt.placelyt.exception.JobNotFoundException;
import com.placelyt.placelyt.repository.JobRepository;
import com.placelyt.placelyt.repository.SavedJobRepository;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class SavedJobService {

    private final SavedJobRepository savedJobRepository;
    private final JobRepository jobRepository;
    private final AuthenticatedUserService authenticatedUserService;
    private final JobService jobService;

    public SavedJobService(
            SavedJobRepository savedJobRepository,
            JobRepository jobRepository,
            AuthenticatedUserService authenticatedUserService,
            JobService jobService) {
        this.savedJobRepository = savedJobRepository;
        this.jobRepository = jobRepository;
        this.authenticatedUserService = authenticatedUserService;
        this.jobService = jobService;
    }

    @Transactional
    public SavedJobResponse saveJob(Long jobId) {
        User student = requireCurrentStudent();

        Job job = jobRepository.findById(jobId)
                .orElseThrow(() -> new JobNotFoundException("Job not found"));

        SavedJob savedJob = savedJobRepository
                .findByUserIdAndJobId(student.getId(), jobId)
                .orElseGet(() -> {
                    SavedJob created = new SavedJob();
                    created.setUser(student);
                    created.setJob(job);
                    created.setSavedAt(LocalDateTime.now());
                    return savedJobRepository.save(created);
                });

        return toResponse(savedJob);
    }

    @Transactional
    public void unsaveJob(Long jobId) {
        User student = requireCurrentStudent();
        savedJobRepository.deleteByUserIdAndJobId(student.getId(), jobId);
    }

    @Transactional(readOnly = true)
    public List<SavedJobResponse> getSavedJobs() {
        User student = requireCurrentStudent();

        return savedJobRepository
                .findByUserIdOrderBySavedAtDesc(student.getId())
                .stream()
                .map(this::toResponse)
                .collect(Collectors.toList());
    }

    private User requireCurrentStudent() {
        User currentUser = authenticatedUserService.getCurrentUser();
        String role = currentUser.getRole();

        if (role == null || !"STUDENT".equalsIgnoreCase(role.replace("ROLE_", ""))) {
            throw new AccessDeniedException("Only students can manage saved jobs");
        }

        return currentUser;
    }

    private SavedJobResponse toResponse(SavedJob savedJob) {
        return new SavedJobResponse(
                savedJob.getId(),
                savedJob.getJob().getId(),
                savedJob.getSavedAt(),
                jobService.toResponse(savedJob.getJob())
        );
    }
}