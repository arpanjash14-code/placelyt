package com.placelyt.placelyt.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

public class RecruiterRegistrationRequest {

    @NotBlank(message = "Name is required")
    @Size(max = 255, message = "Name cannot exceed 255 characters")
    private String name;

    @NotBlank(message = "Company email is required")
    @Email(message = "Please provide a valid email address")
    @Size(max = 255, message = "Email cannot exceed 255 characters")
    private String email;

    @NotBlank(message = "Password is required")
    @Size(min = 8, max = 72,
            message = "Password must be between 8 and 72 characters")
    private String password;

    @Positive(message = "Company ID must be positive")
    private Long companyId;

    @Size(max = 255, message = "Company name cannot exceed 255 characters")
    private String requestedCompanyName;

    @Size(max = 255, message = "Company website cannot exceed 255 characters")
    private String requestedCompanyWebsite;

    @Size(max = 255, message = "Company location cannot exceed 255 characters")
    private String requestedCompanyLocation;

    @Size(max = 120, message = "Company industry cannot exceed 120 characters")
    private String requestedCompanyIndustry;

    public RecruiterRegistrationRequest() {
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getPassword() {
        return password;
    }

    public void setPassword(String password) {
        this.password = password;
    }

    public Long getCompanyId() {
        return companyId;
    }

    public void setCompanyId(Long companyId) {
        this.companyId = companyId;
    }

    public String getRequestedCompanyName() {
        return requestedCompanyName;
    }

    public void setRequestedCompanyName(String requestedCompanyName) {
        this.requestedCompanyName = requestedCompanyName;
    }

    public String getRequestedCompanyWebsite() {
        return requestedCompanyWebsite;
    }

    public void setRequestedCompanyWebsite(String requestedCompanyWebsite) {
        this.requestedCompanyWebsite = requestedCompanyWebsite;
    }

    public String getRequestedCompanyLocation() {
        return requestedCompanyLocation;
    }

    public void setRequestedCompanyLocation(String requestedCompanyLocation) {
        this.requestedCompanyLocation = requestedCompanyLocation;
    }

    public String getRequestedCompanyIndustry() {
        return requestedCompanyIndustry;
    }

    public void setRequestedCompanyIndustry(String requestedCompanyIndustry) {
        this.requestedCompanyIndustry = requestedCompanyIndustry;
    }
}
