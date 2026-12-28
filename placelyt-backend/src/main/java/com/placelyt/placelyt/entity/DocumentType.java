package com.placelyt.placelyt.entity;

import java.util.Set;

public enum DocumentType {

    PROFILE_PHOTO(
            "Clear Background Profile Photo",
            "A clear, front-facing passport-style photo for recruiter verification.",
            Set.of("image/jpeg", "image/png", "image/webp")
    ),
    TENTH_MARKSHEET(
            "10th Marksheet",
            "Class 10 board marksheet or certificate to verify secondary academic record.",
            Set.of("application/pdf", "image/jpeg", "image/png")
    ),
    TWELFTH_MARKSHEET(
            "12th Marksheet",
            "Class 12 / Diploma marksheet to verify higher secondary academic record.",
            Set.of("application/pdf", "image/jpeg", "image/png")
    ),
    LATEST_TRANSCRIPT(
            "Latest Semester Grade Card / Transcript",
            "Most recent university grade card or transcript to verify your CGPA.",
            Set.of("application/pdf", "image/jpeg", "image/png")
    ),
    COLLEGE_ID_CARD(
            "College ID Card",
            "Valid institutional student ID card (UIDAI/DPDP compliant — no Aadhaar required).",
            Set.of("application/pdf", "image/jpeg", "image/png", "image/webp")
    );

    private final String displayName;
    private final String description;
    private final Set<String> allowedContentTypes;

    DocumentType(
            String displayName,
            String description,
            Set<String> allowedContentTypes) {
        this.displayName = displayName;
        this.description = description;
        this.allowedContentTypes = allowedContentTypes;
    }

    public String getDisplayName() {
        return displayName;
    }

    public String getDescription() {
        return description;
    }

    public Set<String> getAllowedContentTypes() {
        return allowedContentTypes;
    }
}
