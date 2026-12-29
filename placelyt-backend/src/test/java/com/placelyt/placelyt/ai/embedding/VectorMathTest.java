package com.placelyt.placelyt.ai.embedding;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class VectorMathTest {

    @Test
    void l2Normalize_producesUnitLengthVector() {
        float[] raw = new float[]{3.0f, 4.0f};
        float[] unit = VectorMath.l2Normalize(raw);

        assertEquals(0.6f, unit[0], 1e-5f);
        assertEquals(0.8f, unit[1], 1e-5f);

        double norm = Math.sqrt(VectorMath.dotProduct(unit, unit));
        assertEquals(1.0, norm, 1e-5);
    }

    @Test
    void cosineSimilarity_identicalOrthogonalAndOpposite() {
        float[] a = new float[]{1.0f, 2.0f, 3.0f};
        float[] scaledA = new float[]{2.0f, 4.0f, 6.0f};
        float[] orthogonal = new float[]{1.0f, 0.0f, 0.0f};
        float[] orthogonalB = new float[]{0.0f, 1.0f, 0.0f};
        float[] opposite = new float[]{-1.0f, -2.0f, -3.0f};

        assertEquals(1.0, VectorMath.cosineSimilarity(a, scaledA), 1e-6);
        assertEquals(0.0, VectorMath.cosineSimilarity(orthogonal, orthogonalB), 1e-6);
        assertEquals(-1.0, VectorMath.cosineSimilarity(a, opposite), 1e-6);
    }

    @Test
    void cosineSimilarity_handlesNullEmptyAndMismatchedLengths() {
        assertEquals(0.0, VectorMath.cosineSimilarity(null, new float[]{1.0f}));
        assertEquals(0.0, VectorMath.cosineSimilarity(new float[0], new float[0]));
        assertEquals(0.0, VectorMath.cosineSimilarity(new float[]{1.0f}, new float[]{1.0f, 2.0f}));
        assertEquals(0.0, VectorMath.cosineSimilarity(new float[]{0.0f, 0.0f}, new float[]{1.0f, 2.0f}));
    }

    @Test
    void serializeAndDeserialize_roundTripsAccurately() {
        float[] original = VectorMath.l2Normalize(new float[]{1.5f, -2.25f, 0.75f, 4.0f});
        String encoded = VectorMath.serialize(original);
        float[] decoded = VectorMath.deserialize(encoded);

        assertEquals(original.length, decoded.length);
        for (int i = 0; i < original.length; i++) {
            assertEquals(original[i], decoded[i], 1e-5f);
        }
    }

    @Test
    void sha256Hex_isDeterministicAndDistinct() {
        String h1 = VectorMath.sha256Hex("Java Spring Boot Backend");
        String h2 = VectorMath.sha256Hex("Java Spring Boot Backend");
        String h3 = VectorMath.sha256Hex("React Frontend Engineer");

        assertEquals(64, h1.length());
        assertEquals(h1, h2);
        assertNotEquals(h1, h3);
    }
}
