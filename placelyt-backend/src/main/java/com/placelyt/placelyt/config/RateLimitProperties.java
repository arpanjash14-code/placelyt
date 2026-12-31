package com.placelyt.placelyt.config;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

@Component
@ConfigurationProperties(prefix = "app.security.rate-limit")
public class RateLimitProperties {

    private boolean enabled = true;
    private int windowSeconds = 60;
    private int authMaxRequests = 20;
    private int aiMaxRequests = 30;
    private int uploadMaxRequests = 20;
    private int generalMaxRequests = 120;

    public boolean isEnabled() {
        return enabled;
    }

    public void setEnabled(boolean enabled) {
        this.enabled = enabled;
    }

    public int getWindowSeconds() {
        return windowSeconds;
    }

    public void setWindowSeconds(int windowSeconds) {
        this.windowSeconds = windowSeconds;
    }

    public int getAuthMaxRequests() {
        return authMaxRequests;
    }

    public void setAuthMaxRequests(int authMaxRequests) {
        this.authMaxRequests = authMaxRequests;
    }

    public int getAiMaxRequests() {
        return aiMaxRequests;
    }

    public void setAiMaxRequests(int aiMaxRequests) {
        this.aiMaxRequests = aiMaxRequests;
    }

    public int getUploadMaxRequests() {
        return uploadMaxRequests;
    }

    public void setUploadMaxRequests(int uploadMaxRequests) {
        this.uploadMaxRequests = uploadMaxRequests;
    }

    public int getGeneralMaxRequests() {
        return generalMaxRequests;
    }

    public void setGeneralMaxRequests(int generalMaxRequests) {
        this.generalMaxRequests = generalMaxRequests;
    }
}
