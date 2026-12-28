package com.placelyt.placelyt.matching;

import com.placelyt.placelyt.dto.RelatedSkillMatch;
import com.placelyt.placelyt.entity.UserSkill;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

@Component
public class SkillMatchingEngine {

    private final SkillTaxonomyService skillTaxonomyService;

    public SkillMatchingEngine() {
        this(new SkillTaxonomyService());
    }

    @Autowired
    public SkillMatchingEngine(SkillTaxonomyService skillTaxonomyService) {
        this.skillTaxonomyService = skillTaxonomyService != null
                ? skillTaxonomyService
                : new SkillTaxonomyService();
    }

    public boolean hasSkill(
            String requiredSkillName,
            List<UserSkill> userSkills) {

        if (requiredSkillName == null ||
                userSkills == null) {

            return false;
        }

        for (UserSkill userSkill : userSkills) {

            if (userSkill == null ||
                    userSkill.getSkill() == null ||
                    userSkill.getSkill().getName() == null) {

                continue;
            }

            if (skillTaxonomyService.areCanonicallyEqual(
                    requiredSkillName,
                    userSkill.getSkill().getName())) {

                return true;
            }
        }

        return false;
    }

    public List<String> findMatchedSkillNames(
            List<String> requiredSkillNames,
            List<UserSkill> userSkills) {

        List<String> matchedSkills = new ArrayList<>();

        if (requiredSkillNames == null ||
                requiredSkillNames.isEmpty()) {

            return matchedSkills;
        }

        for (String requiredSkillName : requiredSkillNames) {

            if (hasSkill(requiredSkillName, userSkills)) {
                matchedSkills.add(requiredSkillName);
            }
        }

        return matchedSkills;
    }

    public List<String> findMissingSkillNames(
            List<String> requiredSkillNames,
            List<UserSkill> userSkills) {

        List<String> missingSkills = new ArrayList<>();

        if (requiredSkillNames == null ||
                requiredSkillNames.isEmpty()) {

            return missingSkills;
        }

        for (String requiredSkillName : requiredSkillNames) {

            if (!hasSkill(requiredSkillName, userSkills)) {
                missingSkills.add(requiredSkillName);
            }
        }

        return missingSkills;
    }

    /**
     * Finds deterministic related or transferable skill matches for required skills
     * that were not already exact/canonical matches.
     */
    public List<RelatedSkillMatch> findRelatedMatches(
            List<String> requiredSkillNames,
            List<UserSkill> userSkills) {

        List<RelatedSkillMatch> relatedMatches = new ArrayList<>();

        if (requiredSkillNames == null || requiredSkillNames.isEmpty()
                || userSkills == null || userSkills.isEmpty()) {
            return relatedMatches;
        }

        List<String> userSkillNames = extractSkillNames(userSkills);

        for (String requiredSkillName : requiredSkillNames) {
            if (hasSkill(requiredSkillName, userSkills)) {
                continue;
            }
            Optional<RelatedSkillMatch> match = skillTaxonomyService.findRelatedMatch(
                    requiredSkillName,
                    userSkillNames
            );
            match.ifPresent(relatedMatches::add);
        }

        return relatedMatches;
    }

    /**
     * Returns required skills that are neither exact/alias matches nor related/transferable matches.
     */
    public List<String> findTrueMissingSkillNames(
            List<String> requiredSkillNames,
            List<UserSkill> userSkills) {

        List<String> trueMissing = new ArrayList<>();

        if (requiredSkillNames == null || requiredSkillNames.isEmpty()) {
            return trueMissing;
        }

        List<String> userSkillNames = extractSkillNames(userSkills);

        for (String requiredSkillName : requiredSkillNames) {
            if (hasSkill(requiredSkillName, userSkills)) {
                continue;
            }
            if (skillTaxonomyService.findRelatedMatch(requiredSkillName, userSkillNames).isEmpty()) {
                trueMissing.add(requiredSkillName);
            }
        }

        return trueMissing;
    }

    public int countMatchedSkills(
            List<String> requiredSkillNames,
            List<UserSkill> userSkills) {

        return findMatchedSkillNames(
                requiredSkillNames,
                userSkills
        ).size();
    }

    private List<String> extractSkillNames(List<UserSkill> userSkills) {
        List<String> names = new ArrayList<>();
        if (userSkills == null) {
            return names;
        }
        for (UserSkill us : userSkills) {
            if (us != null && us.getSkill() != null && us.getSkill().getName() != null) {
                names.add(us.getSkill().getName());
            }
        }
        return names;
    }
}
