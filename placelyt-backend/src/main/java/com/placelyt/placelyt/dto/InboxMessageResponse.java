package com.placelyt.placelyt.dto;

import com.placelyt.placelyt.entity.InboxMessageType;

import java.time.LocalDateTime;

public class InboxMessageResponse {

    private Long id;
    private String senderName;
    private String title;
    private String body;
    private InboxMessageType type;
    private Long relatedApplicationId;
    private Long relatedJobId;
    private boolean read;
    private boolean emailDelivered;
    private LocalDateTime createdAt;

    public InboxMessageResponse(
            Long id,
            String senderName,
            String title,
            String body,
            InboxMessageType type,
            Long relatedApplicationId,
            Long relatedJobId,
            boolean read,
            boolean emailDelivered,
            LocalDateTime createdAt) {
        this.id = id;
        this.senderName = senderName;
        this.title = title;
        this.body = body;
        this.type = type;
        this.relatedApplicationId = relatedApplicationId;
        this.relatedJobId = relatedJobId;
        this.read = read;
        this.emailDelivered = emailDelivered;
        this.createdAt = createdAt;
    }

    public Long getId() {
        return id;
    }

    public String getSenderName() {
        return senderName;
    }

    public String getTitle() {
        return title;
    }

    public String getBody() {
        return body;
    }

    public InboxMessageType getType() {
        return type;
    }

    public Long getRelatedApplicationId() {
        return relatedApplicationId;
    }

    public Long getRelatedJobId() {
        return relatedJobId;
    }

    public boolean isRead() {
        return read;
    }

    public boolean isEmailDelivered() {
        return emailDelivered;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }
}
