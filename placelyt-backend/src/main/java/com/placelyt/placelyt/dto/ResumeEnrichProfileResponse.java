package com.placelyt.placelyt.dto;

import java.util.List;

public class ResumeEnrichProfileResponse {

    private List<String> addedSkills;
    private List<String> skippedSkills;
    private int totalProfileSkills;

    public ResumeEnrichProfileResponse() {
    }

    public ResumeEnrichProfileResponse(
            List<String> addedSkills,
            List<String> skippedSkills,
            int totalProfileSkills) {
        this.addedSkills = addedSkills;
        this.skippedSkills = skippedSkills;
        this.totalProfileSkills = totalProfileSkills;
    }

    public List<String> getAddedSkills() {
        return addedSkills;
    }

    public void setAddedSkills(List<String> addedSkills) {
        this.addedSkills = addedSkills;
    }

    public List<String> getSkippedSkills() {
        return skippedSkills;
    }

    public void setSkippedSkills(List<String> skippedSkills) {
        this.skippedSkills = skippedSkills;
    }

    public int getTotalProfileSkills() {
        return totalProfileSkills;
    }

    public void setTotalProfileSkills(int totalProfileSkills) {
        this.totalProfileSkills = totalProfileSkills;
    }
}
