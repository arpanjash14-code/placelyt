package com.placelyt.placelyt.ai.resume;

import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.springframework.stereotype.Component;

import java.io.IOException;

/**
 * Pure-Java Apache PDFBox implementation of ResumeTextExtractor.
 * Validates size, PDF magic bytes (%PDF-), and rejects scanned/image-only PDFs
 * with insufficient extractable text.
 */
@Component
public class PdfBoxResumeTextExtractor implements ResumeTextExtractor {

    public static final int MAX_RESUME_BYTES = 1024 * 1024; // 1 MB cap matching Placelyt document policy
    public static final int MIN_EXTRACTED_CHARS = 50;
    public static final String EXTRACTOR_NAME = "apache-pdfbox";

    @Override
    public ResumeExtractionResult extractText(byte[] fileBytes, String originalFilename) {
        if (fileBytes == null || fileBytes.length == 0) {
            throw new IllegalArgumentException("Resume PDF file is empty.");
        }
        if (fileBytes.length > MAX_RESUME_BYTES) {
            throw new IllegalArgumentException("Resume PDF exceeds the 1 MB size limit.");
        }
        if (!hasPdfMagicHeader(fileBytes)) {
            throw new IllegalArgumentException("Invalid file format. Please upload a valid PDF resume.");
        }

        try (PDDocument document = Loader.loadPDF(fileBytes)) {
            if (document.isEncrypted()) {
                throw new IllegalArgumentException("Encrypted or password-protected PDFs are not supported.");
            }
            int pageCount = document.getNumberOfPages();
            PDFTextStripper stripper = new PDFTextStripper();
            stripper.setSortByPosition(true);
            String rawText = stripper.getText(document);
            String cleaned = normalizeExtractedText(rawText);

            if (cleaned.replaceAll("\\s+", "").length() < MIN_EXTRACTED_CHARS) {
                throw new IllegalArgumentException(
                        "Could not extract enough readable text from this PDF. " +
                        "If it is a scanned or image-only PDF (e.g., flattened Canva export), " +
                        "please export a text-based PDF from Google Docs, Word, or LaTeX."
                );
            }

            return new ResumeExtractionResult(cleaned, pageCount, EXTRACTOR_NAME);
        } catch (IllegalArgumentException ex) {
            throw ex;
        } catch (IOException ex) {
            throw new IllegalArgumentException("Failed to read PDF file: " + ex.getMessage(), ex);
        }
    }

    private boolean hasPdfMagicHeader(byte[] bytes) {
        if (bytes.length < 5) {
            return false;
        }
        return bytes[0] == '%'
                && bytes[1] == 'P'
                && bytes[2] == 'D'
                && bytes[3] == 'F'
                && bytes[4] == '-';
    }

    private String normalizeExtractedText(String raw) {
        if (raw == null) {
            return "";
        }
        return raw
                .replace("\r\n", "\n")
                .replace('\r', '\n')
                .replaceAll("[ \\t]+", " ")
                .replaceAll("\\n{3,}", "\n\n")
                .trim();
    }
}
