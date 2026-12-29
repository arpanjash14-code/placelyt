package com.placelyt.placelyt.dto;

import java.util.ArrayList;
import java.util.List;

public class JobRecommendationResponse {

    private Long jobId;
    private String jobTitle;
    private String companyName;

    private double matchScore;
    private double ruleScore;
    private double semanticScore;
    private String matchingStrategy = "DETERMINISTIC_ONLY";
    private boolean eligible;

    private List<String> matchedSkills = new ArrayList<>();
    private List<RelatedSkillMatch> relatedMatchedSkills = new ArrayList<>();
    private List<String> missingSkills = new ArrayList<>();
    private List<String> matchHighlights = new ArrayList<>();

    public JobRecommendationResponse() {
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

    public double getMatchScore() {
        return matchScore;
    }

    public void setMatchScore(double matchScore) {
        this.matchScore = matchScore;
    }

    public double getRuleScore() {
        return ruleScore;
    }

    public void setRuleScore(double ruleScore) {
        this.ruleScore = ruleScore;
    }

    public double getSemanticScore() {
        return semanticScore;
    }

    public void setSemanticScore(double semanticScore) {
        this.semanticScore = semanticScore;
    }

    public String getMatchingStrategy() {
        return matchingStrategy;
    }

    public void setMatchingStrategy(String matchingStrategy) {
        this.matchingStrategy = matchingStrategy;
    }

    public boolean isEligible() {
        return eligible;
    }

    public void setEligible(boolean eligible) {
        this.eligible = eligible;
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

    public List<String> getMatchHighlights() {
        return matchHighlights;
    }

    public void setMatchHighlights(List<String> matchHighlights) {
        this.matchHighlights = matchHighlights;
    }
}
