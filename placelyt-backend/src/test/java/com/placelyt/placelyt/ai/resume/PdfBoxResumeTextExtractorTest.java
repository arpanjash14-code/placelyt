package com.placelyt.placelyt.ai.resume;

import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.apache.pdfbox.pdmodel.font.Standard14Fonts;
import org.junit.jupiter.api.Test;

import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;

import static org.junit.jupiter.api.Assertions.*;

class PdfBoxResumeTextExtractorTest {

    private final PdfBoxResumeTextExtractor extractor = new PdfBoxResumeTextExtractor();

    @Test
    void extractsTextFromValidTextBasedPdf() throws Exception {
        byte[] pdfBytes = createSamplePdf(
                "Arpan Jash - Java Backend Developer",
                "Education: B.Tech ECE 2027 CGPA 8.75",
                "Technical Skills: Java, Spring Boot, React.js, MySQL, Docker"
        );

        ResumeExtractionResult result = extractor.extractText(pdfBytes, "arpan-resume.pdf");

        assertEquals(1, result.pageCount());
        assertEquals(PdfBoxResumeTextExtractor.EXTRACTOR_NAME, result.extractorName());
        assertTrue(result.text().contains("Spring Boot"));
        assertTrue(result.text().contains("8.75"));
    }

    @Test
    void rejectsNonPdfMagicHeader() {
        byte[] fakePdf = "This is plain text pretending to be a PDF resume.".getBytes(StandardCharsets.UTF_8);

        IllegalArgumentException ex = assertThrows(
                IllegalArgumentException.class,
                () -> extractor.extractText(fakePdf, "fake.pdf")
        );

        assertTrue(ex.getMessage().toLowerCase().contains("valid pdf"));
    }

    @Test
    void rejectsOversizedPdfOverOneMegabyte() {
        byte[] oversized = new byte[PdfBoxResumeTextExtractor.MAX_RESUME_BYTES + 10];
        oversized[0] = '%';
        oversized[1] = 'P';
        oversized[2] = 'D';
        oversized[3] = 'F';
        oversized[4] = '-';

        IllegalArgumentException ex = assertThrows(
                IllegalArgumentException.class,
                () -> extractor.extractText(oversized, "huge.pdf")
        );

        assertTrue(ex.getMessage().contains("1 MB"));
    }

    @Test
    void rejectsBlankOrScannedImageOnlyPdf() throws Exception {
        byte[] blankPdf;
        try (PDDocument doc = new PDDocument(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            doc.addPage(new PDPage());
            doc.save(out);
            blankPdf = out.toByteArray();
        }

        IllegalArgumentException ex = assertThrows(
                IllegalArgumentException.class,
                () -> extractor.extractText(blankPdf, "scanned.pdf")
        );

        assertTrue(ex.getMessage().toLowerCase().contains("scanned")
                || ex.getMessage().toLowerCase().contains("readable text"));
    }

    private byte[] createSamplePdf(String... lines) throws Exception {
        try (PDDocument doc = new PDDocument(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            PDPage page = new PDPage();
            doc.addPage(page);
            try (PDPageContentStream cs = new PDPageContentStream(doc, page)) {
                cs.beginText();
                cs.setFont(new PDType1Font(Standard14Fonts.FontName.HELVETICA), 11);
                cs.newLineAtOffset(50, 720);
                for (String line : lines) {
                    cs.showText(line);
                    cs.newLineAtOffset(0, -18);
                }
                cs.endText();
            }
            doc.save(out);
            return out.toByteArray();
        }
    }
}
