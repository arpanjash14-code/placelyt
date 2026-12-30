package com.placelyt.placelyt.dto;

public class ResumeTextAnalyzeRequest {

    private String resumeText;
    private String fileName;
    private Long jobId;

    public ResumeTextAnalyzeRequest() {
    }

    public ResumeTextAnalyzeRequest(String resumeText, String fileName, Long jobId) {
        this.resumeText = resumeText;
        this.fileName = fileName;
        this.jobId = jobId;
    }

    public String getResumeText() {
        return resumeText;
    }

    public void setResumeText(String resumeText) {
        this.resumeText = resumeText;
    }

    public String getFileName() {
        return fileName;
    }

    public void setFileName(String fileName) {
        this.fileName = fileName;
    }

    public Long getJobId() {
        return jobId;
    }

    public void setJobId(Long jobId) {
        this.jobId = jobId;
    }
}
