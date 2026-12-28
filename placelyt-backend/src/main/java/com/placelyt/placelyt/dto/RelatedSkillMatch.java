package com.placelyt.placelyt.dto;

public class RelatedSkillMatch {

    private String requiredSkill;
    private String matchedViaSkill;
    private String relationType; // RELATED or TRANSFERABLE
    private String cluster;
    private double confidence;

    public RelatedSkillMatch() {
    }

    public RelatedSkillMatch(
            String requiredSkill,
            String matchedViaSkill,
            String relationType,
            String cluster,
            double confidence) {
        this.requiredSkill = requiredSkill;
        this.matchedViaSkill = matchedViaSkill;
        this.relationType = relationType;
        this.cluster = cluster;
        this.confidence = confidence;
    }

    public String getRequiredSkill() {
        return requiredSkill;
    }

    public void setRequiredSkill(String requiredSkill) {
        this.requiredSkill = requiredSkill;
    }

    public String getMatchedViaSkill() {
        return matchedViaSkill;
    }

    public void setMatchedViaSkill(String matchedViaSkill) {
        this.matchedViaSkill = matchedViaSkill;
    }

    public String getRelationType() {
        return relationType;
    }

    public void setRelationType(String relationType) {
        this.relationType = relationType;
    }

    public String getCluster() {
        return cluster;
    }

    public void setCluster(String cluster) {
        this.cluster = cluster;
    }

    public double getConfidence() {
        return confidence;
    }

    public void setConfidence(double confidence) {
        this.confidence = confidence;
    }
}
