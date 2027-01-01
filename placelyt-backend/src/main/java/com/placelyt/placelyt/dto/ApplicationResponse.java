package com.placelyt.placelyt.dto;

import com.placelyt.placelyt.entity.ApplicationStatus;

import java.time.LocalDateTime;

public class ApplicationResponse {

    private Long id;
    private Long userId;
    private Long jobId;
    private String companyName;
    private String jobTitle;
    private LocalDateTime appliedAt;
    private ApplicationStatus status;
    private String coverLetter;
    private String resumeUrl;
    private String portfolioUrl;
    private String notes;

    // Enriched applicant details for recruiter review (optional, null when not populated)
    private String studentName;
    private String studentEmail;
    private String studentCollege;
    private String studentDegree;
    private String studentBranch;
    private Double studentCgpa;
    private Integer studentGraduationYear;
    private Boolean studentVerified;
    private java.util.List<String> studentSkills;
    private Integer matchPercentage;

    public ApplicationResponse(
            Long id,
            Long userId,
            Long jobId,
            String companyName,
            String jobTitle,
            LocalDateTime appliedAt,
            ApplicationStatus status,
            String coverLetter,
            String resumeUrl,
            String notes) {
        this(
                id,
                userId,
                jobId,
                companyName,
                jobTitle,
                appliedAt,
                status,
                coverLetter,
                resumeUrl,
                null,
                notes
        );
    }

    public ApplicationResponse(
            Long id,
            Long userId,
            Long jobId,
            String companyName,
            String jobTitle,
            LocalDateTime appliedAt,
            ApplicationStatus status,
            String coverLetter,
            String resumeUrl,
            String portfolioUrl,
            String notes) {

        this.id = id;
        this.userId = userId;
        this.jobId = jobId;
        this.companyName = companyName;
        this.jobTitle = jobTitle;
        this.appliedAt = appliedAt;
        this.status = status;
        this.coverLetter = coverLetter;
        this.resumeUrl = resumeUrl;
        this.portfolioUrl = portfolioUrl;
        this.notes = notes;
    }

    public Long getId() {
        return id;
    }

    public Long getUserId() {
        return userId;
    }

    public Long getJobId() {
        return jobId;
    }

    public String getCompanyName() {
        return companyName;
    }

    public String getJobTitle() {
        return jobTitle;
    }

    public LocalDateTime getAppliedAt() {
        return appliedAt;
    }

    public ApplicationStatus getStatus() {
        return status;
    }

    public String getCoverLetter() {
        return coverLetter;
    }

    public String getResumeUrl() {
        return resumeUrl;
    }

    public String getPortfolioUrl() {
        return portfolioUrl;
    }

    public String getNotes() {
        return notes;
    }

    public String getStudentName() {
        return studentName;
    }

    public void setStudentName(String studentName) {
        this.studentName = studentName;
    }

    public String getStudentEmail() {
        return studentEmail;
    }

    public void setStudentEmail(String studentEmail) {
        this.studentEmail = studentEmail;
    }

    public String getStudentCollege() {
        return studentCollege;
    }

    public void setStudentCollege(String studentCollege) {
        this.studentCollege = studentCollege;
    }

    public String getStudentDegree() {
        return studentDegree;
    }

    public void setStudentDegree(String studentDegree) {
        this.studentDegree = studentDegree;
    }

    public String getStudentBranch() {
        return studentBranch;
    }

    public void setStudentBranch(String studentBranch) {
        this.studentBranch = studentBranch;
    }

    public Double getStudentCgpa() {
        return studentCgpa;
    }

    public void setStudentCgpa(Double studentCgpa) {
        this.studentCgpa = studentCgpa;
    }

    public Integer getStudentGraduationYear() {
        return studentGraduationYear;
    }

    public void setStudentGraduationYear(Integer studentGraduationYear) {
        this.studentGraduationYear = studentGraduationYear;
    }

    public Boolean getStudentVerified() {
        return studentVerified;
    }

    public void setStudentVerified(Boolean studentVerified) {
        this.studentVerified = studentVerified;
    }

    public java.util.List<String> getStudentSkills() {
        return studentSkills;
    }

    public void setStudentSkills(java.util.List<String> studentSkills) {
        this.studentSkills = studentSkills;
    }

    public Integer getMatchPercentage() {
        return matchPercentage;
    }

    public void setMatchPercentage(Integer matchPercentage) {
        this.matchPercentage = matchPercentage;
    }
}