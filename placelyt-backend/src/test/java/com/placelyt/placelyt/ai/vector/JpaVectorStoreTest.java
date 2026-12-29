package com.placelyt.placelyt.ai.vector;

import com.placelyt.placelyt.ai.embedding.DeterministicLocalEmbeddingProvider;
import com.placelyt.placelyt.ai.embedding.EmbeddingProperties;
import com.placelyt.placelyt.ai.embedding.EmbeddingService;
import com.placelyt.placelyt.ai.embedding.OpenRouterEmbeddingProvider;
import com.placelyt.placelyt.entity.VectorEmbedding;
import com.placelyt.placelyt.entity.VectorEntityType;
import com.placelyt.placelyt.matching.SkillTaxonomyService;
import com.placelyt.placelyt.repository.VectorEmbeddingRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class JpaVectorStoreTest {

    private VectorEmbeddingRepository repository;
    private EmbeddingService embeddingService;
    private JpaVectorStore vectorStore;

    @BeforeEach
    void setUp() {
        repository = mock(VectorEmbeddingRepository.class);

        EmbeddingProperties properties = new EmbeddingProperties();
        properties.setProvider("local");
        properties.setDimensions(128);

        DeterministicLocalEmbeddingProvider localProvider =
                new DeterministicLocalEmbeddingProvider(properties, new SkillTaxonomyService());
        OpenRouterEmbeddingProvider remoteProvider =
                new OpenRouterEmbeddingProvider(properties);

        embeddingService = new EmbeddingService(properties, remoteProvider, localProvider);
        vectorStore = new JpaVectorStore(repository, embeddingService);
    }

    @Test
    void upsert_skipsReEmbeddingWhenContentHashAndModelUnchanged() {
        String text = "Role: Java Backend Engineer. Required Skills: Java, Spring Boot, MySQL.";
        when(repository.findByEntityTypeAndEntityId(VectorEntityType.JOB, 10L))
                .thenReturn(Optional.empty());
        when(repository.save(any(VectorEmbedding.class))).thenAnswer(inv -> inv.getArgument(0));

        boolean firstInsert = vectorStore.upsert(VectorEntityType.JOB, 10L, "Java Backend", text, null);
        assertTrue(firstInsert);

        ArgumentCaptor<VectorEmbedding> captor = ArgumentCaptor.forClass(VectorEmbedding.class);
        verify(repository, times(1)).save(captor.capture());
        VectorEmbedding saved = captor.getValue();

        when(repository.findByEntityTypeAndEntityId(VectorEntityType.JOB, 10L))
                .thenReturn(Optional.of(saved));

        boolean secondUpsert = vectorStore.upsert(VectorEntityType.JOB, 10L, "Java Backend", text, null);
        assertFalse(secondUpsert);
        verify(repository, times(1)).save(any()); // Not saved a second time
    }

    @Test
    void searchByText_ranksBestSemanticMatchFirstAndAppliesTopK() {
        VectorEmbedding javaJob = buildStoredRecord(
                VectorEntityType.JOB, 1L, "Java Backend Intern",
                "Role: Java Backend Intern. Skills: Java, Spring Boot, REST APIs, MySQL, Hibernate."
        );
        VectorEmbedding reactJob = buildStoredRecord(
                VectorEntityType.JOB, 2L, "React Frontend Intern",
                "Role: Frontend Developer. Skills: React, TypeScript, CSS, Tailwind, HTML."
        );
        VectorEmbedding vlsiJob = buildStoredRecord(
                VectorEntityType.JOB, 3L, "VLSI RTL Engineer",
                "Role: Hardware Verification Engineer. Skills: Verilog, SystemVerilog, FPGA, Digital Electronics."
        );

        when(repository.findByEntityType(VectorEntityType.JOB))
                .thenReturn(List.of(reactJob, vlsiJob, javaJob));

        List<VectorSearchHit> hits = vectorStore.searchByText(
                "Spring Boot microservices backend developer with Java and SQL",
                VectorEntityType.JOB,
                2,
                0.05
        );

        assertFalse(hits.isEmpty());
        assertTrue(hits.size() <= 2);
        assertEquals(1L, hits.get(0).entityId());
        assertEquals("Java Backend Intern", hits.get(0).title());
        if (hits.size() == 2) {
            assertTrue(hits.get(0).score() >= hits.get(1).score());
        }
    }

    private VectorEmbedding buildStoredRecord(
            VectorEntityType type, Long id, String title, String text) {
        when(repository.findByEntityTypeAndEntityId(type, id)).thenReturn(Optional.empty());
        final VectorEmbedding[] holder = new VectorEmbedding[1];
        when(repository.save(any(VectorEmbedding.class))).thenAnswer(inv -> {
            holder[0] = inv.getArgument(0);
            return holder[0];
        });
        vectorStore.upsert(type, id, title, text, null);
        return holder[0];
    }
}
