package com.placelyt.placelyt.dto;

import java.time.LocalDateTime;

public class SavedJobResponse {

    private Long id;
    private Long jobId;
    private LocalDateTime savedAt;
    private JobResponse job;

    public SavedJobResponse(
            Long id,
            Long jobId,
            LocalDateTime savedAt,
            JobResponse job) {
        this.id = id;
        this.jobId = jobId;
        this.savedAt = savedAt;
        this.job = job;
    }

    public Long getId() {
        return id;
    }

    public Long getJobId() {
        return jobId;
    }

    public LocalDateTime getSavedAt() {
        return savedAt;
    }

    public JobResponse getJob() {
        return job;
    }
}
