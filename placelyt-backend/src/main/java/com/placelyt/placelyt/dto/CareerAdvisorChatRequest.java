package com.placelyt.placelyt.dto;

import java.util.ArrayList;
import java.util.List;

/**
 * Request payload for the conversational RAG Career Advisor.
 */
public class CareerAdvisorChatRequest {

    private String message;
    private List<ChatTurn> history = new ArrayList<>();

    public CareerAdvisorChatRequest() {
    }

    public CareerAdvisorChatRequest(String message, List<ChatTurn> history) {
        this.message = message;
        this.history = history != null ? history : new ArrayList<>();
    }

    public String getMessage() {
        return message;
    }

    public void setMessage(String message) {
        this.message = message;
    }

    public List<ChatTurn> getHistory() {
        return history;
    }

    public void setHistory(List<ChatTurn> history) {
        this.history = history != null ? history : new ArrayList<>();
    }

    public static class ChatTurn {
        private String role;
        private String content;

        public ChatTurn() {
        }

        public ChatTurn(String role, String content) {
            this.role = role;
            this.content = content;
        }

        public String getRole() {
            return role;
        }

        public void setRole(String role) {
            this.role = role;
        }

        public String getContent() {
            return content;
        }

        public void setContent(String content) {
            this.content = content;
        }
    }
}
