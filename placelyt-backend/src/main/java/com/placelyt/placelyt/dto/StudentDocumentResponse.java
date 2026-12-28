package com.placelyt.placelyt.dto;

import com.placelyt.placelyt.entity.DocumentType;
import com.placelyt.placelyt.entity.DocumentVerificationStatus;

import java.time.LocalDateTime;
import java.util.Set;

public class StudentDocumentResponse {

    private final Long id;
    private final DocumentType documentType;
    private final String displayName;
    private final String description;
    private final Set<String> allowedContentTypes;
    private final DocumentVerificationStatus status;
    private final String originalFilename;
    private final String contentType;
    private final Long fileSizeBytes;
    private final String rejectionReason;
    private final LocalDateTime uploadedAt;
    private final LocalDateTime reviewedAt;
    private final String downloadUrl;

    public StudentDocumentResponse(
            Long id,
            DocumentType documentType,
            String displayName,
            String description,
            Set<String> allowedContentTypes,
            DocumentVerificationStatus status,
            String originalFilename,
            String contentType,
            Long fileSizeBytes,
            String rejectionReason,
            LocalDateTime uploadedAt,
            LocalDateTime reviewedAt,
            String downloadUrl) {
        this.id = id;
        this.documentType = documentType;
        this.displayName = displayName;
        this.description = description;
        this.allowedContentTypes = allowedContentTypes;
        this.status = status;
        this.originalFilename = originalFilename;
        this.contentType = contentType;
        this.fileSizeBytes = fileSizeBytes;
        this.rejectionReason = rejectionReason;
        this.uploadedAt = uploadedAt;
        this.reviewedAt = reviewedAt;
        this.downloadUrl = downloadUrl;
    }

    public Long getId() {
        return id;
    }

    public DocumentType getDocumentType() {
        return documentType;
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

    public DocumentVerificationStatus getStatus() {
        return status;
    }

    public String getOriginalFilename() {
        return originalFilename;
    }

    public String getContentType() {
        return contentType;
    }

    public Long getFileSizeBytes() {
        return fileSizeBytes;
    }

    public String getRejectionReason() {
        return rejectionReason;
    }

    public LocalDateTime getUploadedAt() {
        return uploadedAt;
    }

    public LocalDateTime getReviewedAt() {
        return reviewedAt;
    }

    public String getDownloadUrl() {
        return downloadUrl;
    }
}
