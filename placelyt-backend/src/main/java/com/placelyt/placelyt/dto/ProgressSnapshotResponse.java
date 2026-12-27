package com.placelyt.placelyt.dto;

import java.time.LocalDate;

public class ProgressSnapshotResponse {

    private Long id;
    private LocalDate snapshotDate;
    private double profileCompleteness;
    private double averageCareerReadiness;
    private int skillsCount;
    private int applicationsCount;
    private int savedJobsCount;

    public ProgressSnapshotResponse(
            Long id,
            LocalDate snapshotDate,
            double profileCompleteness,
            double averageCareerReadiness,
            int skillsCount,
            int applicationsCount,
            int savedJobsCount) {
        this.id = id;
        this.snapshotDate = snapshotDate;
        this.profileCompleteness = profileCompleteness;
        this.averageCareerReadiness = averageCareerReadiness;
        this.skillsCount = skillsCount;
        this.applicationsCount = applicationsCount;
        this.savedJobsCount = savedJobsCount;
    }

    public Long getId() {
        return id;
    }

    public LocalDate getSnapshotDate() {
        return snapshotDate;
    }

    public double getProfileCompleteness() {
        return profileCompleteness;
    }

    public double getAverageCareerReadiness() {
        return averageCareerReadiness;
    }

    public int getSkillsCount() {
        return skillsCount;
    }

    public int getApplicationsCount() {
        return applicationsCount;
    }

    public int getSavedJobsCount() {
        return savedJobsCount;
    }
}
