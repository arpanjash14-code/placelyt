package com.placelyt.placelyt.controller;

import com.placelyt.placelyt.dto.DocumentReviewRequest;
import com.placelyt.placelyt.dto.StudentDocumentResponse;
import com.placelyt.placelyt.dto.VerificationSummaryResponse;
import com.placelyt.placelyt.entity.DocumentType;
import com.placelyt.placelyt.service.StudentVerificationService;
import jakarta.validation.Valid;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/documents")
public class StudentDocumentController {

    private final StudentVerificationService studentVerificationService;

    public StudentDocumentController(StudentVerificationService studentVerificationService) {
        this.studentVerificationService = studentVerificationService;
    }

    @GetMapping("/summary")
    @PreAuthorize("hasRole('STUDENT')")
    public ResponseEntity<VerificationSummaryResponse> getMySummary() {
        return ResponseEntity.ok(studentVerificationService.getMyVerificationSummary());
    }

    @PostMapping(value = "/{documentType}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasRole('STUDENT')")
    public ResponseEntity<StudentDocumentResponse> uploadDocument(
            @PathVariable DocumentType documentType,
            @RequestParam("file") MultipartFile file) {
        return ResponseEntity.ok(studentVerificationService.uploadDocument(documentType, file));
    }

    @PostMapping(value = "/application-resume", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasRole('STUDENT')")
    public ResponseEntity<StudentVerificationService.ApplicationResumeUpload> uploadApplicationResume(
            @RequestParam("file") MultipartFile file) {
        return ResponseEntity.ok(studentVerificationService.uploadApplicationResume(file));
    }

    @GetMapping("/application-resume")
    @PreAuthorize("hasAnyRole('STUDENT','RECRUITER','ADMIN')")
    public ResponseEntity<Resource> downloadApplicationResume(@RequestParam("key") String key) {
        StudentVerificationService.DocumentDownload download =
                studentVerificationService.loadApplicationResumeForDownload(key);

        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"resume.pdf\"")
                .body(download.resource());
    }

    @GetMapping("/{documentId}/download")
    @PreAuthorize("hasAnyRole('STUDENT','RECRUITER','ADMIN')")
    public ResponseEntity<Resource> downloadDocument(@PathVariable Long documentId) {
        StudentVerificationService.DocumentDownload download =
                studentVerificationService.loadDocumentForDownload(documentId);

        MediaType mediaType = MediaType.APPLICATION_OCTET_STREAM;
        if (download.contentType() != null && !download.contentType().isBlank()) {
            mediaType = MediaType.parseMediaType(download.contentType());
        }

        return ResponseEntity.ok()
                .contentType(mediaType)
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        "inline; filename=\"" + download.filename().replace("\"", "") + "\"")
                .body(download.resource());
    }

    @GetMapping("/admin/pending")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<StudentDocumentResponse>> getPendingForAdmin() {
        return ResponseEntity.ok(studentVerificationService.getPendingDocumentsForAdmin());
    }

    @PatchMapping("/admin/{documentId}/review")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<StudentDocumentResponse> reviewDocument(
            @PathVariable Long documentId,
            @Valid @RequestBody DocumentReviewRequest request) {
        return ResponseEntity.ok(studentVerificationService.reviewDocument(documentId, request));
    }
}