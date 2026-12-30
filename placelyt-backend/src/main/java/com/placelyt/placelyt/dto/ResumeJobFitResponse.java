package com.placelyt.placelyt.dto;

import java.util.List;

public class ResumeJobFitResponse {

    private Long jobId;
    private String jobTitle;
    private String companyName;
    private int overallFitScore;
    private int keywordRuleScore;
    private int semanticScore;
    private int hygieneScore;
    private List<String> matchedSkills;
    private List<RelatedSkillMatch> relatedMatchedSkills;
    private List<String> missingSkills;
    private List<String> missingKeywords;
    private List<String> tailoredRecommendations;
    private String analysisMode;

    public ResumeJobFitResponse() {
    }

    public ResumeJobFitResponse(
            Long jobId,
            String jobTitle,
            String companyName,
            int overallFitScore,
            int keywordRuleScore,
            int semanticScore,
            int hygieneScore,
            List<String> matchedSkills,
            List<RelatedSkillMatch> relatedMatchedSkills,
            List<String> missingSkills,
            List<String> missingKeywords,
            List<String> tailoredRecommendations,
            String analysisMode) {
        this.jobId = jobId;
        this.jobTitle = jobTitle;
        this.companyName = companyName;
        this.overallFitScore = overallFitScore;
        this.keywordRuleScore = keywordRuleScore;
        this.semanticScore = semanticScore;
        this.hygieneScore = hygieneScore;
        this.matchedSkills = matchedSkills;
        this.relatedMatchedSkills = relatedMatchedSkills;
        this.missingSkills = missingSkills;
        this.missingKeywords = missingKeywords;
        this.tailoredRecommendations = tailoredRecommendations;
        this.analysisMode = analysisMode;
    }

    public Long getJobId() {
        return jobId;
    }

    public void setJobId(Long jobId) {
        this.jobId = jobId;
    }

    public String getJobTitle() {
        return jobTitle;
    }

    public void setJobTitle(String jobTitle) {
        this.jobTitle = jobTitle;
    }

    public String getCompanyName() {
        return companyName;
    }

    public void setCompanyName(String companyName) {
        this.companyName = companyName;
    }

    public int getOverallFitScore() {
        return overallFitScore;
    }

    public void setOverallFitScore(int overallFitScore) {
        this.overallFitScore = overallFitScore;
    }

    public int getKeywordRuleScore() {
        return keywordRuleScore;
    }

    public void setKeywordRuleScore(int keywordRuleScore) {
        this.keywordRuleScore = keywordRuleScore;
    }

    public int getSemanticScore() {
        return semanticScore;
    }

    public void setSemanticScore(int semanticScore) {
        this.semanticScore = semanticScore;
    }

    public int getHygieneScore() {
        return hygieneScore;
    }

    public void setHygieneScore(int hygieneScore) {
        this.hygieneScore = hygieneScore;
    }

    public List<String> getMatchedSkills() {
        return matchedSkills;
    }

    public void setMatchedSkills(List<String> matchedSkills) {
        this.matchedSkills = matchedSkills;
    }

    public List<RelatedSkillMatch> getRelatedMatchedSkills() {
        return relatedMatchedSkills;
    }

    public void setRelatedMatchedSkills(List<RelatedSkillMatch> relatedMatchedSkills) {
        this.relatedMatchedSkills = relatedMatchedSkills;
    }

    public List<String> getMissingSkills() {
        return missingSkills;
    }

    public void setMissingSkills(List<String> missingSkills) {
        this.missingSkills = missingSkills;
    }

    public List<String> getMissingKeywords() {
        return missingKeywords;
    }

    public void setMissingKeywords(List<String> missingKeywords) {
        this.missingKeywords = missingKeywords;
    }

    public List<String> getTailoredRecommendations() {
        return tailoredRecommendations;
    }

    public void setTailoredRecommendations(List<String> tailoredRecommendations) {
        this.tailoredRecommendations = tailoredRecommendations;
    }

    public String getAnalysisMode() {
        return analysisMode;
    }

    public void setAnalysisMode(String analysisMode) {
        this.analysisMode = analysisMode;
    }
}
