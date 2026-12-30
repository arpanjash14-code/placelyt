package com.placelyt.placelyt.dto;

import java.util.List;

public class ResumeSectionSummary {

    private List<String> detectedSections;
    private List<String> missingSections;
    private int pageCount;
    private int wordCount;
    private int bulletCount;
    private int quantifiedBulletCount;
    private boolean hasEmail;
    private boolean hasPhone;
    private boolean hasGithub;
    private boolean hasLinkedin;
    private boolean hasPortfolio;
    private Double extractedCgpa;
    private Integer extractedGraduationYear;

    public ResumeSectionSummary() {
    }

    public ResumeSectionSummary(
            List<String> detectedSections,
            List<String> missingSections,
            int pageCount,
            int wordCount,
            int bulletCount,
            int quantifiedBulletCount,
            boolean hasEmail,
            boolean hasPhone,
            boolean hasGithub,
            boolean hasLinkedin,
            boolean hasPortfolio,
            Double extractedCgpa,
            Integer extractedGraduationYear) {
        this.detectedSections = detectedSections;
        this.missingSections = missingSections;
        this.pageCount = pageCount;
        this.wordCount = wordCount;
        this.bulletCount = bulletCount;
        this.quantifiedBulletCount = quantifiedBulletCount;
        this.hasEmail = hasEmail;
        this.hasPhone = hasPhone;
        this.hasGithub = hasGithub;
        this.hasLinkedin = hasLinkedin;
        this.hasPortfolio = hasPortfolio;
        this.extractedCgpa = extractedCgpa;
        this.extractedGraduationYear = extractedGraduationYear;
    }

    public List<String> getDetectedSections() {
        return detectedSections;
    }

    public void setDetectedSections(List<String> detectedSections) {
        this.detectedSections = detectedSections;
    }

    public List<String> getMissingSections() {
        return missingSections;
    }

    public void setMissingSections(List<String> missingSections) {
        this.missingSections = missingSections;
    }

    public int getPageCount() {
        return pageCount;
    }

    public void setPageCount(int pageCount) {
        this.pageCount = pageCount;
    }

    public int getWordCount() {
        return wordCount;
    }

    public void setWordCount(int wordCount) {
        this.wordCount = wordCount;
    }

    public int getBulletCount() {
        return bulletCount;
    }

    public void setBulletCount(int bulletCount) {
        this.bulletCount = bulletCount;
    }

    public int getQuantifiedBulletCount() {
        return quantifiedBulletCount;
    }

    public void setQuantifiedBulletCount(int quantifiedBulletCount) {
        this.quantifiedBulletCount = quantifiedBulletCount;
    }

    public boolean isHasEmail() {
        return hasEmail;
    }

    public void setHasEmail(boolean hasEmail) {
        this.hasEmail = hasEmail;
    }

    public boolean isHasPhone() {
        return hasPhone;
    }

    public void setHasPhone(boolean hasPhone) {
        this.hasPhone = hasPhone;
    }

    public boolean isHasGithub() {
        return hasGithub;
    }

    public void setHasGithub(boolean hasGithub) {
        this.hasGithub = hasGithub;
    }

    public boolean isHasLinkedin() {
        return hasLinkedin;
    }

    public void setHasLinkedin(boolean hasLinkedin) {
        this.hasLinkedin = hasLinkedin;
    }

    public boolean isHasPortfolio() {
        return hasPortfolio;
    }

    public void setHasPortfolio(boolean hasPortfolio) {
        this.hasPortfolio = hasPortfolio;
    }

    public Double getExtractedCgpa() {
        return extractedCgpa;
    }

    public void setExtractedCgpa(Double extractedCgpa) {
        this.extractedCgpa = extractedCgpa;
    }

    public Integer getExtractedGraduationYear() {
        return extractedGraduationYear;
    }

    public void setExtractedGraduationYear(Integer extractedGraduationYear) {
        this.extractedGraduationYear = extractedGraduationYear;
    }
}
