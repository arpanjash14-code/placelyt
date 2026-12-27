package com.placelyt.placelyt.entity;

import jakarta.persistence.*;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(
        name = "progress_snapshots",
        uniqueConstraints = {
                @UniqueConstraint(
                        columnNames = {"user_id", "snapshot_date"}
                )
        }
)
public class ProgressSnapshot {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(name = "snapshot_date", nullable = false)
    private LocalDate snapshotDate;

    @Column(nullable = false)
    private double profileCompleteness;

    @Column(nullable = false)
    private double averageCareerReadiness;

    @Column(nullable = false)
    private int skillsCount;

    @Column(nullable = false)
    private int applicationsCount;

    @Column(nullable = false)
    private int savedJobsCount;

    @Column(nullable = false)
    private LocalDateTime updatedAt;

    public ProgressSnapshot() {
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public User getUser() {
        return user;
    }

    public void setUser(User user) {
        this.user = user;
    }

    public LocalDate getSnapshotDate() {
        return snapshotDate;
    }

    public void setSnapshotDate(LocalDate snapshotDate) {
        this.snapshotDate = snapshotDate;
    }

    public double getProfileCompleteness() {
        return profileCompleteness;
    }

    public void setProfileCompleteness(double profileCompleteness) {
        this.profileCompleteness = profileCompleteness;
    }

    public double getAverageCareerReadiness() {
        return averageCareerReadiness;
    }

    public void setAverageCareerReadiness(double averageCareerReadiness) {
        this.averageCareerReadiness = averageCareerReadiness;
    }

    public int getSkillsCount() {
        return skillsCount;
    }

    public void setSkillsCount(int skillsCount) {
        this.skillsCount = skillsCount;
    }

    public int getApplicationsCount() {
        return applicationsCount;
    }

    public void setApplicationsCount(int applicationsCount) {
        this.applicationsCount = applicationsCount;
    }

    public int getSavedJobsCount() {
        return savedJobsCount;
    }

    public void setSavedJobsCount(int savedJobsCount) {
        this.savedJobsCount = savedJobsCount;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(LocalDateTime updatedAt) {
        this.updatedAt = updatedAt;
    }
}
