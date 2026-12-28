package com.placelyt.placelyt.dto;

import com.placelyt.placelyt.entity.DocumentVerificationStatus;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public class DocumentReviewRequest {

    @NotNull(message = "Review status is required")
    private DocumentVerificationStatus status;

    @Size(max = 500, message = "Rejection reason must be at most 500 characters")
    private String rejectionReason;

    public DocumentVerificationStatus getStatus() {
        return status;
    }

    public void setStatus(DocumentVerificationStatus status) {
        this.status = status;
    }

    public String getRejectionReason() {
        return rejectionReason;
    }

    public void setRejectionReason(String rejectionReason) {
        this.rejectionReason = rejectionReason;
    }
}
