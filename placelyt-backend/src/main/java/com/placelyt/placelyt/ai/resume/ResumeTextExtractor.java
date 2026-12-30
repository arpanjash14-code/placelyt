package com.placelyt.placelyt.ai.resume;

/**
 * Pluggable resume text extraction boundary (Phase 9.7).
 * Default implementation uses Apache PDFBox for fast, offline, pure-Java PDF extraction.
 * Can be swapped or decorated with Apache Tika (.docx) or Vision/OCR providers later.
 */
public interface ResumeTextExtractor {

    ResumeExtractionResult extractText(byte[] fileBytes, String originalFilename);
}
