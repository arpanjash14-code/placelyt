package com.placelyt.placelyt.dto;

public class NaturalLanguageSearchRequest {

    private String query;
    private Integer limit;

    public NaturalLanguageSearchRequest() {
    }

    public NaturalLanguageSearchRequest(String query, Integer limit) {
        this.query = query;
        this.limit = limit;
    }

    public String getQuery() {
        return query;
    }

    public void setQuery(String query) {
        this.query = query;
    }

    public Integer getLimit() {
        return limit;
    }

    public void setLimit(Integer limit) {
        this.limit = limit;
    }
}
