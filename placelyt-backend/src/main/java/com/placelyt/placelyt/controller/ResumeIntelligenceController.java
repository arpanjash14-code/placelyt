package com.placelyt.placelyt.controller;

import com.placelyt.placelyt.dto.*;
import com.placelyt.placelyt.service.AuthenticatedUserService;
import com.placelyt.placelyt.service.ResumeIntelligenceService;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/resume")
public class ResumeIntelligenceController {

    private final ResumeIntelligenceService resumeIntelligenceService;
    private final AuthenticatedUserService authenticatedUserService;

    public ResumeIntelligenceController(
            ResumeIntelligenceService resumeIntelligenceService,
            AuthenticatedUserService authenticatedUserService) {
        this.resumeIntelligenceService = resumeIntelligenceService;
        this.authenticatedUserService = authenticatedUserService;
    }

    /**
     * Uploads a PDF resume (max 1 MB), extracts text via Apache PDFBox, detects sections & canonical skills,
     * computes ATS hygiene score, diffs against the student's profile, and optionally compares against a target job.
     */
    @PostMapping(value = "/analyze", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ResumeAnalysisResponse> analyzePdf(
            @RequestParam("file") MultipartFile file,
            @RequestParam(value = "jobId", required = false) Long jobId) {
        Long userId = authenticatedUserService.getCurrentUserId();
        return ResponseEntity.ok(resumeIntelligenceService.analyzePdf(userId, file, jobId));
    }

    /**
     * Analyzes raw pasted resume text (useful when a student wants quick feedback without uploading a PDF).
     */
    @PostMapping("/analyze-text")
    public ResponseEntity<ResumeAnalysisResponse> analyzeText(
            @RequestBody ResumeTextAnalyzeRequest request) {
        Long userId = authenticatedUserService.getCurrentUserId();
        return ResponseEntity.ok(
                resumeIntelligenceService.analyzeText(
                        userId,
                        request != null ? request.getResumeText() : null,
                        request != null ? request.getFileName() : "pasted-resume.txt",
                        1,
                        "plain-text",
                        request != null ? request.getJobId() : null
                )
        );
    }

    /**
     * Compares extracted resume text against any Placelyt job using hybrid Rule + Semantic + Hygiene scoring.
     */
    @PostMapping("/compare")
    public ResponseEntity<ResumeJobFitResponse> compareWithJob(
            @RequestBody ResumeCompareRequest request) {
        Long userId = authenticatedUserService.getCurrentUserId();
        return ResponseEntity.ok(
                resumeIntelligenceService.compareWithJob(
                        userId,
                        request != null ? request.getResumeText() : null,
                        request != null ? request.getJobId() : null
                )
        );
    }

    /**
     * 1-Click Profile Enrichment: adds selected canonical skills extracted from the resume
     * directly to the authenticated student's Placelyt profile (deduplicated canonically).
     */
    @PostMapping("/enrich-profile")
    public ResponseEntity<ResumeEnrichProfileResponse> enrichProfile(
            @RequestBody ResumeEnrichProfileRequest request) {
        Long userId = authenticatedUserService.getCurrentUserId();
        return ResponseEntity.ok(resumeIntelligenceService.enrichProfileSkills(userId, request));
    }
}
