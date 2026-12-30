package com.placelyt.placelyt.dto;

public class ResumeCompareRequest {

    private String resumeText;
    private Long jobId;

    public ResumeCompareRequest() {
    }

    public ResumeCompareRequest(String resumeText, Long jobId) {
        this.resumeText = resumeText;
        this.jobId = jobId;
    }

    public String getResumeText() {
        return resumeText;
    }

    public void setResumeText(String resumeText) {
        this.resumeText = resumeText;
    }

    public Long getJobId() {
        return jobId;
    }

    public void setJobId(Long jobId) {
        this.jobId = jobId;
    }
}
