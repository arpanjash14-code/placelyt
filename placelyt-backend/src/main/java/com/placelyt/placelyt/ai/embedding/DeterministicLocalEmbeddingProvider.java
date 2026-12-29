package com.placelyt.placelyt.ai.embedding;

import com.placelyt.placelyt.matching.SkillTaxonomyService;
import org.springframework.stereotype.Component;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.*;

/**
 * Deterministic, zero-network, zero-cost local embedding provider.
 *
 * Uses signed feature hashing (Weinberger hashing trick) enriched with:
 * - Normalized word unigrams & adjacent word bigrams
 * - Phase 9.1 SkillTaxonomyService semantic expansion (canonical skill, domain cluster, related & transferable skills)
 * - Character 3-grams for morphological similarity (e.g. "microservice" <-> "microservices")
 *
 * Always produces an L2-normalized dense vector so cosine similarity equals the dot product.
 * Guarantees Placelyt's deterministic-fallback architecture even when offline or without an API key.
 */
@Component
public class DeterministicLocalEmbeddingProvider implements EmbeddingProvider {

    public static final String PROVIDER_NAME = "local-deterministic";
    public static final String MODEL_NAME = "placelyt-taxonomy-hash-v1";

    private static final Set<String> STOP_WORDS = Set.of(
            "a", "an", "the", "and", "or", "for", "of", "to", "in", "on", "at", "with",
            "by", "from", "as", "is", "are", "be", "we", "you", "our", "your", "this",
            "that", "it", "will", "can", "into", "using", "build", "work", "working",
            "role", "looking", "strong", "experience", "knowledge", "skills", "skill"
    );

    private final EmbeddingProperties embeddingProperties;
    private final SkillTaxonomyService skillTaxonomyService;

    public DeterministicLocalEmbeddingProvider(
            EmbeddingProperties embeddingProperties,
            SkillTaxonomyService skillTaxonomyService) {
        this.embeddingProperties = embeddingProperties;
        this.skillTaxonomyService = skillTaxonomyService;
    }

    @Override
    public String providerName() {
        return PROVIDER_NAME;
    }

    @Override
    public String modelName() {
        return MODEL_NAME + "-" + getDimensions() + "d";
    }

    @Override
    public boolean isAvailable() {
        return true;
    }

    public int getDimensions() {
        return Math.max(32, embeddingProperties.getDimensions());
    }

    @Override
    public float[] embed(String text) {
        int dim = getDimensions();
        float[] vector = new float[dim];
        if (text == null || text.isBlank()) {
            return vector;
        }

        List<String> tokens = tokenize(text);
        if (tokens.isEmpty()) {
            return vector;
        }

        // 1. Word unigrams + character 3-grams + taxonomy enrichment
        for (int i = 0; i < tokens.size(); i++) {
            String token = tokens.get(i);
            if (!STOP_WORDS.contains(token)) {
                addFeature(vector, "w:" + token, 1.0f);
                addCharacterTrigrams(vector, token, 0.25f);
                enrichFromTaxonomy(vector, token);
            }

            // 2. Adjacent word bigrams (captures multi-word skills like "spring boot", "machine learning")
            if (i + 1 < tokens.size()) {
                String bigram = token + " " + tokens.get(i + 1);
                addFeature(vector, "bg:" + bigram, 1.15f);
                enrichFromTaxonomy(vector, bigram);
            }

            // 3. Adjacent word trigrams for 3-word canonical skills (e.g. "spring data jpa")
            if (i + 2 < tokens.size()) {
                String trigram = token + " " + tokens.get(i + 1) + " " + tokens.get(i + 2);
                enrichFromTaxonomy(vector, trigram);
            }
        }

        return VectorMath.l2Normalize(vector);
    }

    private void enrichFromTaxonomy(float[] vector, String candidate) {
        String cluster = skillTaxonomyService.getCluster(candidate);
        if (SkillTaxonomyService.DEFAULT_CLUSTER.equals(cluster)) {
            return;
        }

        String canonical = skillTaxonomyService.normalize(candidate).toLowerCase(Locale.ROOT);
        addFeature(vector, "canon:" + canonical, 1.6f);
        addFeature(vector, "cluster:" + cluster.toLowerCase(Locale.ROOT), 0.75f);

        for (String related : skillTaxonomyService.getRelatedSkills(candidate)) {
            addFeature(vector, "canon:" + related.toLowerCase(Locale.ROOT), 0.65f);
        }
        for (String transferable : skillTaxonomyService.getTransferableSkills(candidate)) {
            addFeature(vector, "canon:" + transferable.toLowerCase(Locale.ROOT), 0.35f);
        }
    }

    private void addCharacterTrigrams(float[] vector, String token, float weight) {
        if (token.length() < 4) {
            return;
        }
        String padded = "^" + token + "$";
        for (int i = 0; i <= padded.length() - 3; i++) {
            String gram = padded.substring(i, i + 3);
            addFeature(vector, "c3:" + gram, weight);
        }
    }

    /**
     * Signed feature hashing: maps a feature string deterministically to a bucket and +/- sign
     * using SHA-256 bytes so collisions cancel out in expectation.
     */
    private void addFeature(float[] vector, String feature, float weight) {
        byte[] digest = sha256(feature);
        int bucketHash = ((digest[0] & 0x7F) << 24)
                | ((digest[1] & 0xFF) << 16)
                | ((digest[2] & 0xFF) << 8)
                | (digest[3] & 0xFF);
        int index = bucketHash % vector.length;
        float sign = (digest[4] & 1) == 0 ? 1.0f : -1.0f;
        vector[index] += sign * weight;
    }

    private List<String> tokenize(String text) {
        String normalized = text.toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9+#.\\s-]", " ")
                .replaceAll("\\s+", " ")
                .trim();
        if (normalized.isEmpty()) {
            return List.of();
        }
        String[] rawTokens = normalized.split(" ");
        List<String> cleaned = new ArrayList<>(rawTokens.length);
        for (String raw : rawTokens) {
            String trimmed = raw.replaceAll("^[.-]+|[.-]+$", "");
            if (!trimmed.isEmpty()) {
                cleaned.add(trimmed);
            }
        }
        return cleaned;
    }

    private byte[] sha256(String input) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            return md.digest(input.getBytes(StandardCharsets.UTF_8));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 unavailable", e);
        }
    }
}
