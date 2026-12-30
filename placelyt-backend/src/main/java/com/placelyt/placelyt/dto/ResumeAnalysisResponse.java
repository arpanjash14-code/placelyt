package com.placelyt.placelyt.dto;

import java.util.List;

public class ResumeAnalysisResponse {

    private String fileName;
    private String extractorName;
    private String extractedTextPreview;
    private String extractedText;
    private int atsHygieneScore;
    private ResumeSectionSummary sections;
    private List<String> extractedSkills;
    private List<StudentSkillIntelligenceResponse.SkillClusterGroup> skillClusters;
    private List<String> newSkillsForProfile;
    private List<String> alreadyInProfileSkills;
    private List<String> strengths;
    private List<String> improvements;
    private List<String> bulletRewrites;
    private ResumeJobFitResponse jobComparison;
    private String analysisMode;

    public ResumeAnalysisResponse() {
    }

    public ResumeAnalysisResponse(
            String fileName,
            String extractorName,
            String extractedTextPreview,
            String extractedText,
            int atsHygieneScore,
            ResumeSectionSummary sections,
            List<String> extractedSkills,
            List<StudentSkillIntelligenceResponse.SkillClusterGroup> skillClusters,
            List<String> newSkillsForProfile,
            List<String> alreadyInProfileSkills,
            List<String> strengths,
            List<String> improvements,
            List<String> bulletRewrites,
            ResumeJobFitResponse jobComparison,
            String analysisMode) {
        this.fileName = fileName;
        this.extractorName = extractorName;
        this.extractedTextPreview = extractedTextPreview;
        this.extractedText = extractedText;
        this.atsHygieneScore = atsHygieneScore;
        this.sections = sections;
        this.extractedSkills = extractedSkills;
        this.skillClusters = skillClusters;
        this.newSkillsForProfile = newSkillsForProfile;
        this.alreadyInProfileSkills = alreadyInProfileSkills;
        this.strengths = strengths;
        this.improvements = improvements;
        this.bulletRewrites = bulletRewrites;
        this.jobComparison = jobComparison;
        this.analysisMode = analysisMode;
    }

    public String getFileName() {
        return fileName;
    }

    public void setFileName(String fileName) {
        this.fileName = fileName;
    }

    public String getExtractorName() {
        return extractorName;
    }

    public void setExtractorName(String extractorName) {
        this.extractorName = extractorName;
    }

    public String getExtractedTextPreview() {
        return extractedTextPreview;
    }

    public void setExtractedTextPreview(String extractedTextPreview) {
        this.extractedTextPreview = extractedTextPreview;
    }

    public String getExtractedText() {
        return extractedText;
    }

    public void setExtractedText(String extractedText) {
        this.extractedText = extractedText;
    }

    public int getAtsHygieneScore() {
        return atsHygieneScore;
    }

    public void setAtsHygieneScore(int atsHygieneScore) {
        this.atsHygieneScore = atsHygieneScore;
    }

    public ResumeSectionSummary getSections() {
        return sections;
    }

    public void setSections(ResumeSectionSummary sections) {
        this.sections = sections;
    }

    public List<String> getExtractedSkills() {
        return extractedSkills;
    }

    public void setExtractedSkills(List<String> extractedSkills) {
        this.extractedSkills = extractedSkills;
    }

    public List<StudentSkillIntelligenceResponse.SkillClusterGroup> getSkillClusters() {
        return skillClusters;
    }

    public void setSkillClusters(List<StudentSkillIntelligenceResponse.SkillClusterGroup> skillClusters) {
        this.skillClusters = skillClusters;
    }

    public List<String> getNewSkillsForProfile() {
        return newSkillsForProfile;
    }

    public void setNewSkillsForProfile(List<String> newSkillsForProfile) {
        this.newSkillsForProfile = newSkillsForProfile;
    }

    public List<String> getAlreadyInProfileSkills() {
        return alreadyInProfileSkills;
    }

    public void setAlreadyInProfileSkills(List<String> alreadyInProfileSkills) {
        this.alreadyInProfileSkills = alreadyInProfileSkills;
    }

    public List<String> getStrengths() {
        return strengths;
    }

    public void setStrengths(List<String> strengths) {
        this.strengths = strengths;
    }

    public List<String> getImprovements() {
        return improvements;
    }

    public void setImprovements(List<String> improvements) {
        this.improvements = improvements;
    }

    public List<String> getBulletRewrites() {
        return bulletRewrites;
    }

    public void setBulletRewrites(List<String> bulletRewrites) {
        this.bulletRewrites = bulletRewrites;
    }

    public ResumeJobFitResponse getJobComparison() {
        return jobComparison;
    }

    public void setJobComparison(ResumeJobFitResponse jobComparison) {
        this.jobComparison = jobComparison;
    }

    public String getAnalysisMode() {
        return analysisMode;
    }

    public void setAnalysisMode(String analysisMode) {
        this.analysisMode = analysisMode;
    }
}
