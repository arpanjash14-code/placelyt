package com.placelyt.placelyt.dto;

import java.util.List;

public class VerificationSummaryResponse {

    private final int profileCompleteness;
    private final int documentsUploadedCount;
    private final int documentsVerifiedCount;
    private final int totalDocumentsCount;
    private final int overallAccountCompletion;
    private final boolean verifiedStudent;
    private final List<StudentDocumentResponse> documents;

    public VerificationSummaryResponse(
            int profileCompleteness,
            int documentsUploadedCount,
            int documentsVerifiedCount,
            int totalDocumentsCount,
            int overallAccountCompletion,
            boolean verifiedStudent,
            List<StudentDocumentResponse> documents) {
        this.profileCompleteness = profileCompleteness;
        this.documentsUploadedCount = documentsUploadedCount;
        this.documentsVerifiedCount = documentsVerifiedCount;
        this.totalDocumentsCount = totalDocumentsCount;
        this.overallAccountCompletion = overallAccountCompletion;
        this.verifiedStudent = verifiedStudent;
        this.documents = documents;
    }

    public int getProfileCompleteness() {
        return profileCompleteness;
    }

    public int getDocumentsUploadedCount() {
        return documentsUploadedCount;
    }

    public int getDocumentsVerifiedCount() {
        return documentsVerifiedCount;
    }

    public int getTotalDocumentsCount() {
        return totalDocumentsCount;
    }

    public int getOverallAccountCompletion() {
        return overallAccountCompletion;
    }

    public boolean isVerifiedStudent() {
        return verifiedStudent;
    }

    public List<StudentDocumentResponse> getDocuments() {
        return documents;
    }
}
