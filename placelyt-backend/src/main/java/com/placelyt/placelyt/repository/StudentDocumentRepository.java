package com.placelyt.placelyt.repository;

import com.placelyt.placelyt.entity.DocumentType;
import com.placelyt.placelyt.entity.DocumentVerificationStatus;
import com.placelyt.placelyt.entity.StudentDocument;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface StudentDocumentRepository extends JpaRepository<StudentDocument, Long> {

    List<StudentDocument> findByUserIdOrderByDocumentTypeAsc(Long userId);

    Optional<StudentDocument> findByUserIdAndDocumentType(Long userId, DocumentType documentType);

    Optional<StudentDocument> findByIdAndUserId(Long id, Long userId);

    long countByUserId(Long userId);

    List<StudentDocument> findByStatusOrderByUploadedAtAsc(DocumentVerificationStatus status);
}
