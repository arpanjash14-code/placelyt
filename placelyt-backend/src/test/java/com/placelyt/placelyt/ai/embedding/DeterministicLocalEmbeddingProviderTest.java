package com.placelyt.placelyt.ai.embedding;

import com.placelyt.placelyt.matching.SkillTaxonomyService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class DeterministicLocalEmbeddingProviderTest {

    private DeterministicLocalEmbeddingProvider provider;

    @BeforeEach
    void setUp() {
        EmbeddingProperties properties = new EmbeddingProperties();
        properties.setDimensions(128);
        provider = new DeterministicLocalEmbeddingProvider(properties, new SkillTaxonomyService());
    }

    @Test
    void embed_isDeterministicAndUnitNormalized() {
        float[] v1 = provider.embed("Java Spring Boot REST APIs MySQL");
        float[] v2 = provider.embed("Java Spring Boot REST APIs MySQL");

        assertEquals(128, v1.length);
        assertArrayEquals(v1, v2, 1e-6f);

        double norm = Math.sqrt(VectorMath.dotProduct(v1, v1));
        assertEquals(1.0, norm, 1e-5);
    }

    @Test
    void embed_ranksSemanticallyRelatedTechCloserThanUnrelatedDomain() {
        float[] query = provider.embed("Java Spring Boot backend microservices developer");
        float[] backendJob = provider.embed("Backend Engineer building REST APIs with Hibernate, Spring Data JPA, and SQL");
        float[] embeddedJob = provider.embed("VLSI RTL Verilog FPGA digital hardware verification engineer");

        double simBackend = VectorMath.cosineSimilarity(query, backendJob);
        double simEmbedded = VectorMath.cosineSimilarity(query, embeddedJob);

        assertTrue(
                simBackend > simEmbedded + 0.15,
                "Expected backend similarity (" + simBackend + ") to clearly exceed unrelated domain (" + simEmbedded + ")"
        );
    }

    @Test
    void embed_resolvesCanonicalAliasesViaTaxonomy() {
        float[] aliasVec = provider.embed("ReactJS TypeScript");
        float[] canonicalVec = provider.embed("React TS");

        double similarity = VectorMath.cosineSimilarity(aliasVec, canonicalVec);
        assertTrue(
                similarity > 0.65,
                "Expected alias and canonical vectors to be highly similar, got " + similarity
        );
    }

    @Test
    void embed_blankInputReturnsZeroVector() {
        float[] empty = provider.embed("   ");
        assertEquals(128, empty.length);
        assertEquals(0.0, VectorMath.dotProduct(empty, empty), 1e-6);
    }
}
