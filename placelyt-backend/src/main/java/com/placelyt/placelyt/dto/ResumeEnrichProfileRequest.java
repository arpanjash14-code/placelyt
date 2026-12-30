package com.placelyt.placelyt.dto;

import java.util.List;

public class ResumeEnrichProfileRequest {

    private List<String> skills;
    private String defaultProficiency;

    public ResumeEnrichProfileRequest() {
    }

    public ResumeEnrichProfileRequest(List<String> skills, String defaultProficiency) {
        this.skills = skills;
        this.defaultProficiency = defaultProficiency;
    }

    public List<String> getSkills() {
        return skills;
    }

    public void setSkills(List<String> skills) {
        this.skills = skills;
    }

    public String getDefaultProficiency() {
        return defaultProficiency;
    }

    public void setDefaultProficiency(String defaultProficiency) {
        this.defaultProficiency = defaultProficiency;
    }
}
