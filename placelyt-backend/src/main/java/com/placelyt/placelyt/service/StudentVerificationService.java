package com.placelyt.placelyt.service;

import com.placelyt.placelyt.dto.DocumentReviewRequest;
import com.placelyt.placelyt.dto.StudentDocumentResponse;
import com.placelyt.placelyt.dto.VerificationSummaryResponse;
import com.placelyt.placelyt.entity.DocumentType;
import com.placelyt.placelyt.entity.DocumentVerificationStatus;
import com.placelyt.placelyt.entity.InboxMessageType;
import com.placelyt.placelyt.entity.StudentDocument;
import com.placelyt.placelyt.entity.StudentProfile;
import com.placelyt.placelyt.entity.User;
import com.placelyt.placelyt.repository.StudentDocumentRepository;
import com.placelyt.placelyt.repository.StudentProfileRepository;
import com.placelyt.placelyt.service.storage.DocumentStorageService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;

@Service
public class StudentVerificationService {

    private static final long MAX_FILE_SIZE_BYTES = 1L * 1024 * 1024; // 1 MB

    private final StudentDocumentRepository studentDocumentRepository;
    private final StudentProfileRepository studentProfileRepository;
    private final DocumentStorageService documentStorageService;
    private final AuthenticatedUserService authenticatedUserService;
    private final String demoEmail;
    private InboxService inboxService;

    public StudentVerificationService(
            StudentDocumentRepository studentDocumentRepository,
            StudentProfileRepository studentProfileRepository,
            DocumentStorageService documentStorageService,
            AuthenticatedUserService authenticatedUserService,
            @Value("${app.demo.email:demo@placelyt.dev}") String demoEmail) {
        this.studentDocumentRepository = studentDocumentRepository;
        this.studentProfileRepository = studentProfileRepository;
        this.documentStorageService = documentStorageService;
        this.authenticatedUserService = authenticatedUserService;
        this.demoEmail = demoEmail;
    }

    @Autowired(required = false)
    public void setInboxService(InboxService inboxService) {
        this.inboxService = inboxService;
    }

    @Transactional
    public VerificationSummaryResponse getMyVerificationSummary() {
        User student = requireCurrentStudent();
        seedDemoDocumentsIfEmpty(student);
        return buildSummary(student);
    }

    @Transactional(readOnly = true)
    public boolean isUserVerified(Long userId) {
        if (userId == null) {
            return false;
        }
        int profileCompleteness = studentProfileRepository
                .findByUserId(userId)
                .map(this::calculateProfileCompleteness)
                .orElse(0);
        if (profileCompleteness < 100) {
            return false;
        }
        long verifiedCount = studentDocumentRepository
                .findByUserIdOrderByDocumentTypeAsc(userId)
                .stream()
                .filter(doc -> doc.getStatus() == DocumentVerificationStatus.VERIFIED)
                .map(StudentDocument::getDocumentType)
                .distinct()
                .count();
        return verifiedCount == DocumentType.values().length;
    }

    @Transactional
    public StudentDocumentResponse uploadDocument(DocumentType documentType, MultipartFile file) {
        User student = requireCurrentStudent();
        seedDemoDocumentsIfEmpty(student);

        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("Please select a file to upload.");
        }
        if (file.getSize() > MAX_FILE_SIZE_BYTES) {
            throw new IllegalArgumentException("File exceeds the maximum allowed size of 1 MB.");
        }

        String contentType = file.getContentType() != null ? file.getContentType().toLowerCase() : "";
        if (!documentType.getAllowedContentTypes().contains(contentType)) {
            throw new IllegalArgumentException(
                    "Unsupported file type for " + documentType.getDisplayName()
                            + ". Allowed: " + String.join(", ", documentType.getAllowedContentTypes())
            );
        }

        StudentDocument doc = studentDocumentRepository
                .findByUserIdAndDocumentType(student.getId(), documentType)
                .orElseGet(() -> {
                    StudentDocument created = new StudentDocument();
                    created.setUser(student);
                    created.setDocumentType(documentType);
                    return created;
                });

        String previousStorageKey = doc.getStorageKey();
        String newStorageKey = documentStorageService.store(student.getId(), documentType.name(), file);

        doc.setOriginalFilename(
                file.getOriginalFilename() != null && !file.getOriginalFilename().isBlank()
                        ? file.getOriginalFilename()
                        : documentType.name().toLowerCase()
        );
        doc.setContentType(contentType);
        doc.setFileSizeBytes(file.getSize());
        doc.setStorageKey(newStorageKey);
        doc.setStatus(DocumentVerificationStatus.PENDING_REVIEW);
        doc.setRejectionReason(null);
        doc.setUploadedAt(LocalDateTime.now());
        doc.setReviewedAt(null);
        doc.setReviewedByUserId(null);

        StudentDocument saved = studentDocumentRepository.save(doc);
        if (previousStorageKey != null && !previousStorageKey.equals(newStorageKey)) {
            documentStorageService.deleteIfExists(previousStorageKey);
        }

        return toResponse(documentType, saved);
    }

    /**
     * Uploads a per-job tailored Resume PDF during job application (stored via pluggable storage).
     */
    public ApplicationResumeUpload uploadApplicationResume(MultipartFile file) {
        User student = requireCurrentStudent();

        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("Please select a resume PDF to upload.");
        }
        if (file.getSize() > MAX_FILE_SIZE_BYTES) {
            throw new IllegalArgumentException("Resume file exceeds the maximum allowed size of 1 MB.");
        }

        String contentType = file.getContentType() != null ? file.getContentType().toLowerCase() : "";
        if (!"application/pdf".equals(contentType)) {
            throw new IllegalArgumentException("Only PDF files are supported for resume uploads.");
        }

        String storageKey = documentStorageService.store(student.getId(), "application_resume", file);
        String encodedKey = URLEncoder.encode(storageKey, StandardCharsets.UTF_8);
        String originalFilename = file.getOriginalFilename() != null && !file.getOriginalFilename().isBlank()
                ? file.getOriginalFilename()
                : "resume.pdf";

        return new ApplicationResumeUpload(
                "/api/documents/application-resume?key=" + encodedKey,
                originalFilename,
                file.getSize()
        );
    }

    @Transactional(readOnly = true)
    public DocumentDownload loadApplicationResumeForDownload(String storageKey) {
        User currentUser = authenticatedUserService.getCurrentUser();
        if (storageKey == null || storageKey.isBlank() || !storageKey.contains("/application_resume-")) {
            throw new IllegalArgumentException("Invalid resume key");
        }

        boolean isOwner = storageKey.startsWith("user-" + currentUser.getId() + "/");
        boolean isAdmin = hasRole(currentUser, "ADMIN");
        boolean isActiveRecruiter = hasRole(currentUser, "RECRUITER") && currentUser.isRecruiterActive();

        if (!isOwner && !isAdmin && !isActiveRecruiter) {
            throw new AccessDeniedException("You do not have permission to access this resume");
        }

        Resource resource = documentStorageService.loadAsResource(storageKey);
        return new DocumentDownload("resume.pdf", "application/pdf", resource);
    }

    @Transactional(readOnly = true)
    public DocumentDownload loadDocumentForDownload(Long documentId) {
        User currentUser = authenticatedUserService.getCurrentUser();
        StudentDocument doc = studentDocumentRepository.findById(documentId)
                .orElseThrow(() -> new IllegalArgumentException("Document not found"));

        boolean isOwner = doc.getUser() != null && doc.getUser().getId().equals(currentUser.getId());
        boolean isAdmin = hasRole(currentUser, "ADMIN");
        boolean isActiveRecruiter = hasRole(currentUser, "RECRUITER") && currentUser.isRecruiterActive();

        if (!isOwner && !isAdmin && !isActiveRecruiter) {
            throw new AccessDeniedException("You do not have permission to access this document");
        }

        Resource resource = documentStorageService.loadAsResource(doc.getStorageKey());
        return new DocumentDownload(doc.getOriginalFilename(), doc.getContentType(), resource);
    }

    @Transactional(readOnly = true)
    public List<StudentDocumentResponse> getPendingDocumentsForAdmin() {
        requireAdmin();
        return studentDocumentRepository
                .findByStatusOrderByUploadedAtAsc(DocumentVerificationStatus.PENDING_REVIEW)
                .stream()
                .map(doc -> toResponse(doc.getDocumentType(), doc))
                .toList();
    }

    @Transactional
    public StudentDocumentResponse reviewDocument(Long documentId, DocumentReviewRequest request) {
        User admin = requireAdmin();

        if (request.getStatus() != DocumentVerificationStatus.VERIFIED
                && request.getStatus() != DocumentVerificationStatus.REJECTED) {
            throw new IllegalArgumentException("Review status must be VERIFIED or REJECTED.");
        }

        if (request.getStatus() == DocumentVerificationStatus.REJECTED
                && (request.getRejectionReason() == null || request.getRejectionReason().isBlank())) {
            throw new IllegalArgumentException("A rejection reason is required when rejecting a document.");
        }

        StudentDocument doc = studentDocumentRepository.findById(documentId)
                .orElseThrow(() -> new IllegalArgumentException("Document not found"));

        doc.setStatus(request.getStatus());
        doc.setRejectionReason(
                request.getStatus() == DocumentVerificationStatus.REJECTED
                        ? request.getRejectionReason().trim()
                        : null
        );
        doc.setReviewedAt(LocalDateTime.now());
        doc.setReviewedByUserId(admin.getId());

        StudentDocument saved = studentDocumentRepository.save(doc);

        if (inboxService != null && doc.getUser() != null) {
            String docName = doc.getDocumentType().getDisplayName();
            if (saved.getStatus() == DocumentVerificationStatus.VERIFIED) {
                inboxService.sendDualChannelMessage(
                        doc.getUser(),
                        "Placelyt Verification Team",
                        "Document verified: " + docName,
                        "Your " + docName + " has been verified. Once your profile is 100% complete and all 5 verification documents are verified, your Verified Student badge unlocks automatically.",
                        InboxMessageType.DOCUMENT_VERIFICATION,
                        null,
                        null
                );
            } else {
                inboxService.sendDualChannelMessage(
                        doc.getUser(),
                        "Placelyt Verification Team",
                        "Action needed: " + docName + " was not approved",
                        "Your " + docName + " could not be verified. Reason: " + saved.getRejectionReason()
                                + ". Please re-upload a clear copy in Documents & Verification.",
                        InboxMessageType.DOCUMENT_VERIFICATION,
                        null,
                        null
                );
            }
        }

        return toResponse(saved.getDocumentType(), saved);
    }

    private VerificationSummaryResponse buildSummary(User student) {
        int profileCompleteness = studentProfileRepository
                .findByUserId(student.getId())
                .map(this::calculateProfileCompleteness)
                .orElse(0);

        Map<DocumentType, StudentDocument> byType = new EnumMap<>(DocumentType.class);
        for (StudentDocument doc : studentDocumentRepository.findByUserIdOrderByDocumentTypeAsc(student.getId())) {
            byType.put(doc.getDocumentType(), doc);
        }

        int uploadedCount = 0;
        int verifiedCount = 0;
        List<StudentDocumentResponse> items = new ArrayList<>();

        for (DocumentType type : DocumentType.values()) {
            StudentDocument existing = byType.get(type);
            if (existing != null && existing.getStatus() != DocumentVerificationStatus.REJECTED) {
                uploadedCount++;
            }
            if (existing != null && existing.getStatus() == DocumentVerificationStatus.VERIFIED) {
                verifiedCount++;
            }
            items.add(toResponse(type, existing));
        }

        int totalDocs = DocumentType.values().length;
        int docPercent = (int) Math.round((uploadedCount * 100.0) / totalDocs);
        int overallCompletion = (int) Math.round((profileCompleteness * 0.5) + (docPercent * 0.5));
        boolean verifiedStudent = profileCompleteness == 100 && verifiedCount == totalDocs;

        return new VerificationSummaryResponse(
                profileCompleteness,
                uploadedCount,
                verifiedCount,
                totalDocs,
                overallCompletion,
                verifiedStudent,
                items
        );
    }

    private void seedDemoDocumentsIfEmpty(User user) {
        if (demoEmail == null
                || !demoEmail.equalsIgnoreCase(user.getEmail())
                || studentDocumentRepository.countByUserId(user.getId()) > 0) {
            return;
        }

        LocalDateTime now = LocalDateTime.now();
        List<StudentDocument> demoDocs = new ArrayList<>();
        for (DocumentType type : DocumentType.values()) {
            StudentDocument doc = new StudentDocument();
            doc.setUser(user);
            doc.setDocumentType(type);
            doc.setStatus(DocumentVerificationStatus.VERIFIED);
            boolean isPhoto = type == DocumentType.PROFILE_PHOTO;
            doc.setOriginalFilename(type.name().toLowerCase() + (isPhoto ? ".jpg" : ".pdf"));
            doc.setContentType(isPhoto ? "image/jpeg" : "application/pdf");
            doc.setFileSizeBytes(isPhoto ? 148_200L : 312_400L);
            doc.setStorageKey("demo://" + type.name().toLowerCase());
            doc.setUploadedAt(now.minusDays(10));
            doc.setReviewedAt(now.minusDays(9));
            demoDocs.add(doc);
        }
        studentDocumentRepository.saveAll(demoDocs);
    }

    private int calculateProfileCompleteness(StudentProfile profile) {
        int filled = 0;
        int total = 7;
        if (isNonBlank(profile.getFullName())) filled++;
        if (isNonBlank(profile.getCollege())) filled++;
        if (isNonBlank(profile.getDegree())) filled++;
        if (isNonBlank(profile.getBranch())) filled++;
        if (profile.getGraduationYear() != null) filled++;
        if (profile.getCgpa() != null) filled++;
        if (isNonBlank(profile.getLocation())) filled++;
        return (int) Math.round((filled * 100.0) / total);
    }

    private boolean isNonBlank(String value) {
        return value != null && !value.trim().isEmpty();
    }

    private StudentDocumentResponse toResponse(DocumentType type, StudentDocument doc) {
        if (doc == null) {
            return new StudentDocumentResponse(
                    null,
                    type,
                    type.getDisplayName(),
                    type.getDescription(),
                    type.getAllowedContentTypes(),
                    DocumentVerificationStatus.NOT_UPLOADED,
                    null,
                    null,
                    null,
                    null,
                    null,
                    null,
                    null
            );
        }
        String downloadUrl = doc.getStorageKey() != null && doc.getStorageKey().startsWith("demo://")
                ? null
                : "/api/documents/" + doc.getId() + "/download";
        return new StudentDocumentResponse(
                doc.getId(),
                type,
                type.getDisplayName(),
                type.getDescription(),
                type.getAllowedContentTypes(),
                doc.getStatus(),
                doc.getOriginalFilename(),
                doc.getContentType(),
                doc.getFileSizeBytes(),
                doc.getRejectionReason(),
                doc.getUploadedAt(),
                doc.getReviewedAt(),
                downloadUrl
        );
    }

    private User requireCurrentStudent() {
        User user = authenticatedUserService.getCurrentUser();
        if (!hasRole(user, "STUDENT")) {
            throw new AccessDeniedException("Only students can manage verification documents");
        }
        return user;
    }

    private User requireAdmin() {
        User user = authenticatedUserService.getCurrentUser();
        if (!hasRole(user, "ADMIN")) {
            throw new AccessDeniedException("Only admins can review student documents");
        }
        return user;
    }

    private boolean hasRole(User user, String expectedRole) {
        return user != null
                && user.getRole() != null
                && expectedRole.equalsIgnoreCase(user.getRole().replace("ROLE_", ""));
    }

    public record DocumentDownload(String filename, String contentType, Resource resource) {}

    public record ApplicationResumeUpload(String resumeUrl, String originalFilename, long fileSizeBytes) {}
}