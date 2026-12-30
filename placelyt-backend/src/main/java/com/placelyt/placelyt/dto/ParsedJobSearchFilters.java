package com.placelyt.placelyt.dto;

import com.placelyt.placelyt.entity.EmploymentType;
import com.placelyt.placelyt.entity.WorkMode;

import java.util.List;

public class ParsedJobSearchFilters {

    private WorkMode workMode;
    private EmploymentType employmentType;
    private String location;
    private List<String> skills;
    private Double minSalary;
    private Integer graduationYear;
    private List<String> roleKeywords;
    private String parserMode;

    public ParsedJobSearchFilters() {
    }

    public ParsedJobSearchFilters(
            WorkMode workMode,
            EmploymentType employmentType,
            String location,
            List<String> skills,
            Double minSalary,
            Integer graduationYear,
            List<String> roleKeywords,
            String parserMode) {
        this.workMode = workMode;
        this.employmentType = employmentType;
        this.location = location;
        this.skills = skills;
        this.minSalary = minSalary;
        this.graduationYear = graduationYear;
        this.roleKeywords = roleKeywords;
        this.parserMode = parserMode;
    }

    public WorkMode getWorkMode() {
        return workMode;
    }

    public void setWorkMode(WorkMode workMode) {
        this.workMode = workMode;
    }

    public EmploymentType getEmploymentType() {
        return employmentType;
    }

    public void setEmploymentType(EmploymentType employmentType) {
        this.employmentType = employmentType;
    }

    public String getLocation() {
        return location;
    }

    public void setLocation(String location) {
        this.location = location;
    }

    public List<String> getSkills() {
        return skills;
    }

    public void setSkills(List<String> skills) {
        this.skills = skills;
    }

    public Double getMinSalary() {
        return minSalary;
    }

    public void setMinSalary(Double minSalary) {
        this.minSalary = minSalary;
    }

    public Integer getGraduationYear() {
        return graduationYear;
    }

    public void setGraduationYear(Integer graduationYear) {
        this.graduationYear = graduationYear;
    }

    public List<String> getRoleKeywords() {
        return roleKeywords;
    }

    public void setRoleKeywords(List<String> roleKeywords) {
        this.roleKeywords = roleKeywords;
    }

    public String getParserMode() {
        return parserMode;
    }

    public void setParserMode(String parserMode) {
        this.parserMode = parserMode;
    }
}
