package com.placelyt.placelyt.dto;

import java.util.List;

public class NaturalLanguageJobSearchResponse {

    private String originalQuery;
    private ParsedJobSearchFilters parsedFilters;
    private int totalMatches;
    private boolean relaxedMatch;
    private String explanation;
    private List<JobResponse> results;

    public NaturalLanguageJobSearchResponse() {
    }

    public NaturalLanguageJobSearchResponse(
            String originalQuery,
            ParsedJobSearchFilters parsedFilters,
            int totalMatches,
            boolean relaxedMatch,
            String explanation,
            List<JobResponse> results) {
        this.originalQuery = originalQuery;
        this.parsedFilters = parsedFilters;
        this.totalMatches = totalMatches;
        this.relaxedMatch = relaxedMatch;
        this.explanation = explanation;
        this.results = results;
    }

    public String getOriginalQuery() {
        return originalQuery;
    }

    public void setOriginalQuery(String originalQuery) {
        this.originalQuery = originalQuery;
    }

    public ParsedJobSearchFilters getParsedFilters() {
        return parsedFilters;
    }

    public void setParsedFilters(ParsedJobSearchFilters parsedFilters) {
        this.parsedFilters = parsedFilters;
    }

    public int getTotalMatches() {
        return totalMatches;
    }

    public void setTotalMatches(int totalMatches) {
        this.totalMatches = totalMatches;
    }

    public boolean isRelaxedMatch() {
        return relaxedMatch;
    }

    public void setRelaxedMatch(boolean relaxedMatch) {
        this.relaxedMatch = relaxedMatch;
    }

    public String getExplanation() {
        return explanation;
    }

    public void setExplanation(String explanation) {
        this.explanation = explanation;
    }

    public List<JobResponse> getResults() {
        return results;
    }

    public void setResults(List<JobResponse> results) {
        this.results = results;
    }
}
