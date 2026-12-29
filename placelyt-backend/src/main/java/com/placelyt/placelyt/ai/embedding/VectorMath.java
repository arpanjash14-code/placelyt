package com.placelyt.placelyt.ai.embedding;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.Locale;

/**
 * Pure vector math, normalization, serialization, and content-hashing utilities
 * for Placelyt's semantic embedding & vector store layer.
 */
public final class VectorMath {

    private VectorMath() {
    }

    /**
     * Returns an L2-normalized unit copy of the input vector (||v||_2 = 1).
     * If the input is null, empty, or all zeros, returns a zero copy of the same length.
     */
    public static float[] l2Normalize(float[] vector) {
        if (vector == null || vector.length == 0) {
            return new float[0];
        }

        double sumSq = 0.0;
        for (float v : vector) {
            sumSq += (double) v * (double) v;
        }

        float[] result = new float[vector.length];
        if (sumSq <= 1e-12) {
            return result;
        }

        double norm = Math.sqrt(sumSq);
        for (int i = 0; i < vector.length; i++) {
            result[i] = (float) (vector[i] / norm);
        }
        return result;
    }

    /**
     * Computes the dot product of two vectors.
     * For L2-normalized vectors, dotProduct(a, b) == cosineSimilarity(a, b).
     */
    public static double dotProduct(float[] a, float[] b) {
        if (a == null || b == null || a.length == 0 || a.length != b.length) {
            return 0.0;
        }
        double sum = 0.0;
        for (int i = 0; i < a.length; i++) {
            sum += (double) a[i] * (double) b[i];
        }
        return sum;
    }

    /**
     * Computes cosine similarity in [-1.0, 1.0]: (a . b) / (||a|| * ||b||).
     * Returns 0.0 when either vector is null, empty, zero, or has mismatched dimensions.
     */
    public static double cosineSimilarity(float[] a, float[] b) {
        if (a == null || b == null || a.length == 0 || a.length != b.length) {
            return 0.0;
        }

        double dot = 0.0;
        double normA = 0.0;
        double normB = 0.0;

        for (int i = 0; i < a.length; i++) {
            double va = a[i];
            double vb = b[i];
            dot += va * vb;
            normA += va * va;
            normB += vb * vb;
        }

        if (normA <= 1e-12 || normB <= 1e-12) {
            return 0.0;
        }

        double similarity = dot / (Math.sqrt(normA) * Math.sqrt(normB));
        return Math.max(-1.0, Math.min(1.0, similarity));
    }

    /**
     * Serializes a float vector into a compact comma-separated string for DB storage.
     */
    public static String serialize(float[] vector) {
        if (vector == null || vector.length == 0) {
            return "";
        }
        StringBuilder sb = new StringBuilder(vector.length * 10);
        for (int i = 0; i < vector.length; i++) {
            if (i > 0) {
                sb.append(',');
            }
            sb.append(String.format(Locale.ROOT, "%.6f", vector[i]));
        }
        return sb.toString();
    }

    /**
     * Deserializes a comma-separated vector string back into a float array.
     */
    public static float[] deserialize(String serialized) {
        if (serialized == null || serialized.isBlank()) {
            return new float[0];
        }
        String[] parts = serialized.split(",");
        float[] vector = new float[parts.length];
        for (int i = 0; i < parts.length; i++) {
            vector[i] = Float.parseFloat(parts[i].trim());
        }
        return vector;
    }

    /**
     * Computes a deterministic SHA-256 hex digest of the input text
     * so unchanged records can skip redundant re-embedding.
     */
    public static String sha256Hex(String text) {
        String safe = text == null ? "" : text;
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(safe.getBytes(StandardCharsets.UTF_8));
            StringBuilder hex = new StringBuilder(hash.length * 2);
            for (byte b : hash) {
                hex.append(String.format("%02x", b));
            }
            return hex.toString();
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 algorithm is unavailable", e);
        }
    }
}
