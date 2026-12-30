package com.placelyt.placelyt.ai.resume;

public record ResumeExtractionResult(
        String text,
        int pageCount,
        String extractorName
) {
}
