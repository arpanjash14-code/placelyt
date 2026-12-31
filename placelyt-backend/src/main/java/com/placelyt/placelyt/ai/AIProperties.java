package com.placelyt.placelyt.ai;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

@Component
@ConfigurationProperties(prefix = "ai")
public class AIProperties {

    private boolean enabled;
    private String provider;
    private String apiKey;
    private String model;
    private String baseUrl;
    private int connectTimeout;
    private int readTimeout;
    private int maxRetries = 2;
    private long retryBackoffMs = 350;
    private double promptCostPerMillionUsd = 0.15;
    private double completionCostPerMillionUsd = 0.60;

    public boolean isEnabled() {
        return enabled;
    }

    public void setEnabled(boolean enabled) {
        this.enabled = enabled;
    }

    public String getProvider() {
        return provider;
    }

    public void setProvider(String provider) {
        this.provider = provider;
    }

    public String getApiKey() {
        return apiKey;
    }

    public void setApiKey(String apiKey) {
        this.apiKey = apiKey;
    }

    public String getModel() {
        return model;
    }

    public void setModel(String model) {
        this.model = model;
    }

    public String getBaseUrl() {
        return baseUrl;
    }

    public void setBaseUrl(String baseUrl) {
        this.baseUrl = baseUrl;
    }

    public int getConnectTimeout() {
        return connectTimeout;
    }

    public void setConnectTimeout(int connectTimeout) {
        this.connectTimeout = connectTimeout;
    }

    public int getReadTimeout() {
        return readTimeout;
    }

    public void setReadTimeout(int readTimeout) {
        this.readTimeout = readTimeout;
    }

    public int getMaxRetries() {
        return maxRetries;
    }

    public void setMaxRetries(int maxRetries) {
        this.maxRetries = maxRetries;
    }

    public long getRetryBackoffMs() {
        return retryBackoffMs;
    }

    public void setRetryBackoffMs(long retryBackoffMs) {
        this.retryBackoffMs = retryBackoffMs;
    }

    public double getPromptCostPerMillionUsd() {
        return promptCostPerMillionUsd;
    }

    public void setPromptCostPerMillionUsd(double promptCostPerMillionUsd) {
        this.promptCostPerMillionUsd = promptCostPerMillionUsd;
    }

    public double getCompletionCostPerMillionUsd() {
        return completionCostPerMillionUsd;
    }

    public void setCompletionCostPerMillionUsd(double completionCostPerMillionUsd) {
        this.completionCostPerMillionUsd = completionCostPerMillionUsd;
    }
}