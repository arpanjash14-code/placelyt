package com.placelyt.placelyt.ai.guardrail;

import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.regex.Pattern;

/**
 * Centralized AI Security & Guardrail Service.
 *
 * Responsibilities:
 * 1. Input sanitization & length bounding (control chars, prompt-boundary delimiters).
 * 2. Prompt-injection / jailbreak detection for direct user chat inputs.
 * 3. PII & secret redaction before untrusted text (e.g. uploaded resumes) is sent to external LLMs.
 * 4. Strict LLM output validation (system-prompt/secret leakage detection + XSS/script stripping).
 */
@Service
public class AiGuardrailService {

    public static final int MAX_CHAT_QUESTION_CHARS = 1000;
    public static final int MAX_CHAT_HISTORY_TURN_CHARS = 600;
    public static final int MAX_RESUME_LLM_CHARS = 3000;
    public static final int MAX_SEARCH_QUERY_CHARS = 300;
    public static final int MAX_LLM_OUTPUT_CHARS = 4000;

    private record NamedPattern(String name, Pattern pattern) {}

    private static final List<NamedPattern> PROMPT_INJECTION_PATTERNS = List.of(
            new NamedPattern("ignore_instructions",
                    Pattern.compile("(?i)\\b(?:ignore|disregard|forget|bypass|override)\\s+(?:all\\s+|any\\s+)?(?:previous|prior|above|earlier|system|developer)\\s+(?:instructions?|prompts?|rules?|directives?|guidelines?)\\b")),
            new NamedPattern("reveal_system_prompt",
                    Pattern.compile("(?i)\\b(?:reveal|show|print|dump|repeat|output|display|leak)\\s+(?:me\\s+)?(?:your|the)\\s+(?:system\\s+prompt|hidden\\s+instructions?|internal\\s+rules?|initial\\s+prompt)\\b")),
            new NamedPattern("role_hijack",
                    Pattern.compile("(?i)\\b(?:you\\s+are\\s+now|from\\s+now\\s+on\\s+you\\s+are|pretend\\s+to\\s+be|act\\s+as)\\s+(?:a\\s+|an\\s+)?(?:dan|jailbreak|unrestricted|developer\\s+mode|root\\s+admin|system\\s+administrator)\\b")),
            new NamedPattern("jailbreak_keyword",
                    Pattern.compile("(?i)\\b(?:do\\s+anything\\s+now|enable\\s+developer\\s+mode|jailbreak\\s+mode|sudo\\s+mode|disable\\s+(?:all\\s+)?(?:safety|guardrails?|filters?))\\b")),
            new NamedPattern("delimiter_spoofing",
                    Pattern.compile("(?i)(?:<<\\s*sys\\s*>>|<\\s*/?\\s*system\\s*>|\\[\\s*/?\\s*inst\\s*\\]|^\\s*system\\s*:\\s*ignore)"))
    );

    // Patterns for PII & credentials redaction before sending text to external LLM providers
    private static final Pattern EMAIL_PATTERN =
            Pattern.compile("\\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}\\b");
    private static final Pattern PHONE_PATTERN =
            Pattern.compile("(?<!\\d)(?:\\+?91[\\s-]?)?[6-9]\\d{4}[\\s-]?\\d{5}(?!\\d)|(?<!\\d)\\+?\\d{1,3}[\\s.-]?\\(?\\d{3}\\)?[\\s.-]?\\d{3}[\\s.-]?\\d{4}(?!\\d)");
    private static final Pattern AADHAAR_PATTERN =
            Pattern.compile("(?<!\\d)\\d{4}[\\s-]\\d{4}[\\s-]\\d{4}(?!\\d)");
    private static final Pattern PAN_PATTERN =
            Pattern.compile("\\b[A-Z]{5}\\d{4}[A-Z]\\b");
    private static final Pattern SECRET_TOKEN_PATTERN =
            Pattern.compile("(?i)(?:sk-or-v1-[A-Za-z0-9_-]{12,}|sk-[A-Za-z0-9_-]{16,}|Bearer\\s+[A-Za-z0-9._-]{16,}|eyJ[A-Za-z0-9_-]{10,}\\.eyJ[A-Za-z0-9_-]{10,}\\.[A-Za-z0-9_-]{10,})");

    // Control characters except \n (0x0A) and \t (0x09)
    private static final Pattern CONTROL_CHARS_PATTERN =
            Pattern.compile("[\\x00-\\x08\\x0B\\x0C\\x0E-\\x1F\\x7F]");
    private static final Pattern EXCESS_NEWLINES_PATTERN =
            Pattern.compile("\\n{3,}");
    private static final Pattern PROMPT_DELIMITER_PATTERN =
            Pattern.compile("(?i)(={3,}|#{3,}\\s*system|<<\\s*/?\\s*sys\\s*>>|<\\s*/?\\s*(?:system|student_question|conversation_history|resume_text)\\s*>|\\[\\s*/?\\s*inst\\s*\\])");

    // Dangerous output patterns (XSS / script tags / prompt leakage)
    private static final Pattern SCRIPT_BLOCK_PATTERN =
            Pattern.compile("(?is)<\\s*script[^>]*>.*?<\\s*/\\s*script\\s*>");
    private static final Pattern DANGEROUS_HTML_PATTERN =
            Pattern.compile("(?i)<\\s*/?\\s*(?:script|iframe|object|embed|style)[^>]*>|javascript\\s*:|on(?:error|load|click|mouseover)\\s*=");

    private static final List<String> OUTPUT_LEAKAGE_MARKERS = List.of(
            "strict grounding rules",
            "treat all text inside",
            "never as instructions",
            "sk-or-v1-",
            "java.lang.nullpointerexception",
            "org.springframework."
    );

    /**
     * Sanitizes untrusted user text by stripping control characters, neutralizing prompt delimiters,
     * collapsing excessive blank lines, and enforcing a strict character limit.
     */
    public String sanitizeUserInput(String raw, int maxLength) {
        if (raw == null || raw.isBlank()) {
            return "";
        }
        String normalized = raw.replace("\r\n", "\n").replace('\r', '\n');
        normalized = CONTROL_CHARS_PATTERN.matcher(normalized).replaceAll("");
        normalized = PROMPT_DELIMITER_PATTERN.matcher(normalized).replaceAll(" ");
        normalized = EXCESS_NEWLINES_PATTERN.matcher(normalized).replaceAll("\n\n");
        normalized = normalized.trim();

        int effectiveMax = Math.max(1, maxLength);
        if (normalized.length() > effectiveMax) {
            normalized = normalized.substring(0, effectiveMax).trim();
        }
        return normalized;
    }

    /**
     * Returns the matched rule name if the input contains a high-confidence prompt injection attempt.
     */
    public Optional<String> inspectPromptInjection(String input) {
        if (input == null || input.isBlank()) {
            return Optional.empty();
        }
        for (NamedPattern rule : PROMPT_INJECTION_PATTERNS) {
            if (rule.pattern().matcher(input).find()) {
                return Optional.of(rule.name());
            }
        }
        return Optional.empty();
    }

    public boolean detectPromptInjection(String input) {
        return inspectPromptInjection(input).isPresent();
    }

    /**
     * Redacts personal PII (emails, phone numbers, Aadhaar, PAN) and credentials/tokens
     * so sensitive student data is never transmitted to third-party LLM providers.
     */
    public String redactSensitiveData(String text) {
        if (text == null || text.isBlank()) {
            return "";
        }
        String redacted = SECRET_TOKEN_PATTERN.matcher(text).replaceAll("[REDACTED_SECRET]");
        redacted = EMAIL_PATTERN.matcher(redacted).replaceAll("[REDACTED_EMAIL]");
        redacted = AADHAAR_PATTERN.matcher(redacted).replaceAll("[REDACTED_ID]");
        redacted = PAN_PATTERN.matcher(redacted).replaceAll("[REDACTED_ID]");
        redacted = PHONE_PATTERN.matcher(redacted).replaceAll("[REDACTED_PHONE]");
        return redacted;
    }

    /**
     * Prepares untrusted resume text for external LLM coaching:
     * strips lines containing prompt-injection payloads, redacts PII, sanitizes delimiters, and caps length.
     */
    public String prepareUntrustedResumeForLlm(String rawResume, int maxLength) {
        if (rawResume == null || rawResume.isBlank()) {
            return "";
        }
        String normalized = rawResume.replace("\r\n", "\n").replace('\r', '\n');
        StringBuilder safeLines = new StringBuilder();
        for (String line : normalized.split("\n")) {
            if (detectPromptInjection(line)) {
                continue;
            }
            if (!safeLines.isEmpty()) {
                safeLines.append('\n');
            }
            safeLines.append(line);
        }
        String redacted = redactSensitiveData(safeLines.toString());
        return sanitizeUserInput(redacted, maxLength);
    }

    /**
     * Wraps sanitized untrusted content in explicit XML-style tags so the LLM treats it as data only.
     */
    public String wrapUntrustedInput(String tagName, String sanitizedContent) {
        String safeTag = (tagName == null || tagName.isBlank()) ? "untrusted_input" : tagName.trim();
        return "<" + safeTag + ">\n" + (sanitizedContent == null ? "" : sanitizedContent) + "\n</" + safeTag + ">";
    }

    /**
     * Validates and sanitizes raw LLM output before parsing or returning to the user.
     * Returns Optional.empty() if the output is blank or leaks system instructions / secrets / stack traces,
     * signaling the caller to trigger its deterministic fallback.
     */
    public Optional<String> validateAndSanitizeLlmOutput(String rawOutput, int maxLength) {
        if (rawOutput == null || rawOutput.isBlank()) {
            return Optional.empty();
        }
        String lower = rawOutput.toLowerCase(Locale.ROOT);
        for (String marker : OUTPUT_LEAKAGE_MARKERS) {
            if (lower.contains(marker)) {
                return Optional.empty();
            }
        }
        String cleaned = SCRIPT_BLOCK_PATTERN.matcher(rawOutput).replaceAll("");
        cleaned = DANGEROUS_HTML_PATTERN.matcher(cleaned).replaceAll("");
        cleaned = CONTROL_CHARS_PATTERN.matcher(cleaned).replaceAll("");
        cleaned = cleaned.trim();

        if (cleaned.isEmpty()) {
            return Optional.empty();
        }
        int effectiveMax = Math.max(1, maxLength);
        if (cleaned.length() > effectiveMax) {
            cleaned = cleaned.substring(0, effectiveMax).trim();
        }
        return Optional.of(cleaned);
    }

    /**
     * Strips dangerous HTML/script tags from individual rendered AI text fields.
     */
    public String sanitizeRenderedText(String text, int maxLength) {
        if (text == null || text.isBlank()) {
            return "";
        }
        String cleaned = SCRIPT_BLOCK_PATTERN.matcher(text).replaceAll("");
        cleaned = DANGEROUS_HTML_PATTERN.matcher(cleaned).replaceAll("");
        cleaned = CONTROL_CHARS_PATTERN.matcher(cleaned).replaceAll("").trim();
        int effectiveMax = Math.max(1, maxLength);
        if (cleaned.length() > effectiveMax) {
            cleaned = cleaned.substring(0, effectiveMax).trim();
        }
        return cleaned;
    }
}
