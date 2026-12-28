package com.placelyt.placelyt.dto;

import java.util.ArrayList;
import java.util.List;

public class SkillNormalizationResponse {

    private String input;
    private String canonicalName;
    private String cluster;
    private List<String> aliases = new ArrayList<>();
    private List<String> relatedSkills = new ArrayList<>();
    private List<String> transferableSkills = new ArrayList<>();

    public SkillNormalizationResponse() {
    }

    public SkillNormalizationResponse(
            String input,
            String canonicalName,
            String cluster,
            List<String> aliases,
            List<String> relatedSkills,
            List<String> transferableSkills) {
        this.input = input;
        this.canonicalName = canonicalName;
        this.cluster = cluster;
        this.aliases = aliases;
        this.relatedSkills = relatedSkills;
        this.transferableSkills = transferableSkills;
    }

    public String getInput() {
        return input;
    }

    public void setInput(String input) {
        this.input = input;
    }

    public String getCanonicalName() {
        return canonicalName;
    }

    public void setCanonicalName(String canonicalName) {
        this.canonicalName = canonicalName;
    }

    public String getCluster() {
        return cluster;
    }

    public void setCluster(String cluster) {
        this.cluster = cluster;
    }

    public List<String> getAliases() {
        return aliases;
    }

    public void setAliases(List<String> aliases) {
        this.aliases = aliases;
    }

    public List<String> getRelatedSkills() {
        return relatedSkills;
    }

    public void setRelatedSkills(List<String> relatedSkills) {
        this.relatedSkills = relatedSkills;
    }

    public List<String> getTransferableSkills() {
        return transferableSkills;
    }

    public void setTransferableSkills(List<String> transferableSkills) {
        this.transferableSkills = transferableSkills;
    }
}
