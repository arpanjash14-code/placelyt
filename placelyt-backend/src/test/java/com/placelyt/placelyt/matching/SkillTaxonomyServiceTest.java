package com.placelyt.placelyt.matching;

import com.placelyt.placelyt.dto.RelatedSkillMatch;
import com.placelyt.placelyt.dto.StudentSkillIntelligenceResponse;
import com.placelyt.placelyt.entity.Skill;
import com.placelyt.placelyt.entity.UserSkill;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;

class SkillTaxonomyServiceTest {

    private final SkillTaxonomyService taxonomy = new SkillTaxonomyService();
    private final SkillMatchingEngine matchingEngine = new SkillMatchingEngine(taxonomy);

    @Test
    void shouldNormalizeCommonSkillAliasesToCanonicalNames() {
        assertEquals("React", taxonomy.normalize("React.js"));
        assertEquals("React", taxonomy.normalize("ReactJS"));
        assertEquals("JavaScript", taxonomy.normalize("JS"));
        assertEquals("PostgreSQL", taxonomy.normalize("Postgres"));
        assertEquals("Spring Boot", taxonomy.normalize("SpringBoot"));
        assertEquals("Data Structures & Algorithms", taxonomy.normalize("DSA"));
        assertEquals("C++", taxonomy.normalize("cpp"));
        assertEquals("C#", taxonomy.normalize(".NET"));
        assertEquals("Kubernetes", taxonomy.normalize("k8s"));
        assertEquals("Microcontrollers", taxonomy.normalize("ESP32"));
    }

    @Test
    void shouldMatchCanonicalAliasesInSkillMatchingEngine() {
        UserSkill reactJs = createUserSkill("React.js");
        UserSkill postgres = createUserSkill("Postgres");

        assertTrue(matchingEngine.hasSkill("React", List.of(reactJs, postgres)));
        assertTrue(matchingEngine.hasSkill("PostgreSQL", List.of(reactJs, postgres)));
        assertFalse(matchingEngine.hasSkill("Angular", List.of(reactJs, postgres)));
    }

    @Test
    void shouldFindRelatedAndTransferableMatchesWhenExactMatchIsMissing() {
        UserSkill postgres = createUserSkill("PostgreSQL");
        UserSkill react = createUserSkill("React");

        // PostgreSQL is directly RELATED to SQL
        Optional<RelatedSkillMatch> sqlMatch = taxonomy.findRelatedMatch(
                "SQL",
                List.of("PostgreSQL", "React")
        );
        assertTrue(sqlMatch.isPresent());
        assertEquals("RELATED", sqlMatch.get().getRelationType());
        assertEquals("PostgreSQL", sqlMatch.get().getMatchedViaSkill());

        // React is TRANSFERABLE to Angular
        Optional<RelatedSkillMatch> angularMatch = taxonomy.findRelatedMatch(
                "Angular",
                List.of("PostgreSQL", "React")
        );
        assertTrue(angularMatch.isPresent());
        assertEquals("TRANSFERABLE", angularMatch.get().getRelationType());
        assertEquals("React", angularMatch.get().getMatchedViaSkill());

        // SkillMatchingEngine returns related matches only for non-exact required skills
        List<RelatedSkillMatch> related = matchingEngine.findRelatedMatches(
                List.of("React.js", "SQL", "Angular", "Rust"),
                List.of(postgres, react)
        );
        assertEquals(2, related.size());
        assertTrue(related.stream().anyMatch(m -> m.getRequiredSkill().equals("SQL")));
        assertTrue(related.stream().anyMatch(m -> m.getRequiredSkill().equals("Angular")));

        List<String> trueMissing = matchingEngine.findTrueMissingSkillNames(
                List.of("React.js", "SQL", "Angular", "Rust"),
                List.of(postgres, react)
        );
        assertEquals(List.of("Rust"), trueMissing);
    }

    @Test
    void shouldClusterStudentStackAndSuggestNextSkills() {
        StudentSkillIntelligenceResponse summary = taxonomy.analyzeStudentStack(
                List.of("Java 17", "SpringBoot", "MySQL", "React.js", "JS")
        );

        assertEquals(5, summary.getNormalizedSkills().size());
        assertTrue(summary.getNormalizedSkills().contains("Java"));
        assertTrue(summary.getNormalizedSkills().contains("Spring Boot"));
        assertTrue(summary.getNormalizedSkills().contains("React"));
        assertFalse(summary.getClusters().isEmpty());
        assertFalse(summary.getSuggestedNextSkills().isEmpty());
        // Should not suggest skills the student already has
        assertFalse(summary.getSuggestedNextSkills().contains("Java"));
        assertFalse(summary.getSuggestedNextSkills().contains("React"));
    }

    private UserSkill createUserSkill(String name) {
        Skill skill = new Skill();
        skill.setName(name);
        UserSkill userSkill = new UserSkill();
        userSkill.setSkill(skill);
        return userSkill;
    }
}
