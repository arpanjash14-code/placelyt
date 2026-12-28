package com.placelyt.placelyt.dto;

import java.util.ArrayList;
import java.util.List;

public class StudentSkillIntelligenceResponse {

    private List<String> normalizedSkills = new ArrayList<>();
    private List<SkillClusterGroup> clusters = new ArrayList<>();
    private List<String> suggestedNextSkills = new ArrayList<>();
    private List<String> transferableCapabilities = new ArrayList<>();

    public StudentSkillIntelligenceResponse() {
    }

    public StudentSkillIntelligenceResponse(
            List<String> normalizedSkills,
            List<SkillClusterGroup> clusters,
            List<String> suggestedNextSkills,
            List<String> transferableCapabilities) {
        this.normalizedSkills = normalizedSkills;
        this.clusters = clusters;
        this.suggestedNextSkills = suggestedNextSkills;
        this.transferableCapabilities = transferableCapabilities;
    }

    public List<String> getNormalizedSkills() {
        return normalizedSkills;
    }

    public void setNormalizedSkills(List<String> normalizedSkills) {
        this.normalizedSkills = normalizedSkills;
    }

    public List<SkillClusterGroup> getClusters() {
        return clusters;
    }

    public void setClusters(List<SkillClusterGroup> clusters) {
        this.clusters = clusters;
    }

    public List<String> getSuggestedNextSkills() {
        return suggestedNextSkills;
    }

    public void setSuggestedNextSkills(List<String> suggestedNextSkills) {
        this.suggestedNextSkills = suggestedNextSkills;
    }

    public List<String> getTransferableCapabilities() {
        return transferableCapabilities;
    }

    public void setTransferableCapabilities(List<String> transferableCapabilities) {
        this.transferableCapabilities = transferableCapabilities;
    }

    public static class SkillClusterGroup {
        private String clusterName;
        private List<String> skills = new ArrayList<>();

        public SkillClusterGroup() {
        }

        public SkillClusterGroup(String clusterName, List<String> skills) {
            this.clusterName = clusterName;
            this.skills = skills;
        }

        public String getClusterName() {
            return clusterName;
        }

        public void setClusterName(String clusterName) {
            this.clusterName = clusterName;
        }

        public List<String> getSkills() {
            return skills;
        }

        public void setSkills(List<String> skills) {
            this.skills = skills;
        }
    }
}
