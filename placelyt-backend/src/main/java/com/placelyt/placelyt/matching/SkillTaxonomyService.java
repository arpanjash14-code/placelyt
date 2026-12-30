package com.placelyt.placelyt.matching;

import com.placelyt.placelyt.dto.RelatedSkillMatch;
import com.placelyt.placelyt.dto.SkillNormalizationResponse;
import com.placelyt.placelyt.dto.StudentSkillIntelligenceResponse;
import org.springframework.stereotype.Component;

import java.util.*;
import java.util.regex.Pattern;

/**
 * Deterministic Semantic Skill Intelligence engine (Phase 9.1).
 *
 * Provides:
 * - Canonical skill normalization & alias resolution (e.g. "React.js" -> "React", "Postgres" -> "PostgreSQL")
 * - Domain clustering (Backend, Frontend, Databases, Cloud & DevOps, Data & AI/ML, Core CS, Embedded & Electronics, etc.)
 * - Related & transferable skill graph for partial-credit semantic matching and deterministic fallback
 */
@Component
public class SkillTaxonomyService {

    public static final double RELATED_CONFIDENCE = 0.65;
    public static final double TRANSFERABLE_CONFIDENCE = 0.40;
    public static final String DEFAULT_CLUSTER = "General & Other";

    private static class SkillSpec {
        final String canonicalName;
        final String cluster;
        final List<String> aliases;
        final List<String> relatedSkills;
        final List<String> transferableSkills;

        SkillSpec(
                String canonicalName,
                String cluster,
                List<String> aliases,
                List<String> relatedSkills,
                List<String> transferableSkills) {
            this.canonicalName = canonicalName;
            this.cluster = cluster;
            this.aliases = aliases;
            this.relatedSkills = relatedSkills;
            this.transferableSkills = transferableSkills;
        }
    }

    private final Map<String, SkillSpec> byKey = new LinkedHashMap<>();
    private final Map<String, SkillSpec> byCanonicalLower = new LinkedHashMap<>();

    public SkillTaxonomyService() {
        registerAll();
    }

    private void register(
            String canonicalName,
            String cluster,
            List<String> aliases,
            List<String> relatedSkills,
            List<String> transferableSkills) {

        SkillSpec spec = new SkillSpec(
                canonicalName,
                cluster,
                aliases,
                relatedSkills,
                transferableSkills
        );

        byCanonicalLower.put(canonicalName.toLowerCase(Locale.ROOT), spec);
        byKey.put(canonicalKey(canonicalName), spec);

        for (String alias : aliases) {
            byKey.put(canonicalKey(alias), spec);
        }
    }

    private void registerAll() {
        // --- BACKEND ---
        register("Java", "Backend",
                List.of("Core Java", "Java 8", "Java 11", "Java 17", "Java 21", "J2EE", "JDK"),
                List.of("Spring Boot", "Spring Framework", "Spring Data JPA", "Maven", "REST APIs"),
                List.of("Kotlin", "C#", "Object-Oriented Programming", "Backend Development"));

        register("Spring Boot", "Backend",
                List.of("SpringBoot", "Spring-Boot", "Spring Boot Framework"),
                List.of("Java", "Spring Framework", "Spring Data JPA", "Spring Security", "REST APIs", "Microservices"),
                List.of("Backend Development", "Node.js", "FastAPI", "Django"));

        register("Spring Framework", "Backend",
                List.of("Spring", "Spring MVC", "Spring Core"),
                List.of("Java", "Spring Boot", "Spring Data JPA", "Spring Security", "REST APIs"),
                List.of("Backend Development", "Microservices"));

        register("Spring Data JPA", "Backend",
                List.of("JPA", "Hibernate", "Hibernate ORM", "Spring JPA"),
                List.of("Java", "Spring Boot", "SQL", "MySQL", "PostgreSQL"),
                List.of("Database Design", "Backend Development"));

        register("Spring Security", "Backend",
                List.of("Spring-Security", "JWT Auth"),
                List.of("Spring Boot", "Java", "REST APIs"),
                List.of("Web Security", "OAuth2", "Backend Development"));

        register("Node.js", "Backend",
                List.of("Node", "NodeJS", "Node JS"),
                List.of("JavaScript", "TypeScript", "Express.js", "REST APIs", "MongoDB"),
                List.of("Backend Development", "Spring Boot", "FastAPI"));

        register("Express.js", "Backend",
                List.of("Express", "ExpressJS", "Express JS"),
                List.of("Node.js", "JavaScript", "TypeScript", "REST APIs"),
                List.of("Backend Development", "FastAPI", "Spring Boot"));

        register("Python", "Backend",
                List.of("Python 3", "Python3", "Py"),
                List.of("Django", "FastAPI", "Flask", "Pandas", "NumPy", "Machine Learning"),
                List.of("Scripting", "Backend Development", "Data Analysis", "Automation"));

        register("Django", "Backend",
                List.of("Django Framework", "Django REST Framework", "DRF"),
                List.of("Python", "REST APIs", "PostgreSQL", "SQL"),
                List.of("Backend Development", "FastAPI", "Flask", "Spring Boot"));

        register("FastAPI", "Backend",
                List.of("Fast API", "Fast-API"),
                List.of("Python", "REST APIs", "PostgreSQL", "Docker"),
                List.of("Backend Development", "Django", "Flask", "Node.js"));

        register("Flask", "Backend",
                List.of("Flask Framework"),
                List.of("Python", "REST APIs", "SQL"),
                List.of("Backend Development", "FastAPI", "Django"));

        register("Go", "Backend",
                List.of("Golang", "Go Lang"),
                List.of("Microservices", "Docker", "Kubernetes", "REST APIs", "Distributed Systems"),
                List.of("Backend Development", "Rust", "Java", "System Design"));

        register("C#", "Backend",
                List.of("CSharp", "C Sharp", ".NET", "ASP.NET", "ASP.NET Core", "DotNet"),
                List.of("SQL", "REST APIs", "Microservices"),
                List.of("Java", "Object-Oriented Programming", "Backend Development"));

        register("REST APIs", "Backend",
                List.of("REST", "RESTful APIs", "RESTful", "REST API", "Web APIs", "API Development"),
                List.of("Spring Boot", "Node.js", "Express.js", "FastAPI", "Postman"),
                List.of("GraphQL", "Microservices", "Backend Development"));

        register("GraphQL", "Backend",
                List.of("Graph QL", "Apollo GraphQL"),
                List.of("Node.js", "TypeScript", "React", "REST APIs"),
                List.of("Backend Development", "API Design"));

        register("Microservices", "Backend",
                List.of("Microservice Architecture", "Microservices Architecture"),
                List.of("Spring Boot", "Docker", "Kubernetes", "REST APIs", "Kafka", "System Design"),
                List.of("Distributed Systems", "Backend Development", "Cloud Architecture"));

        register("Kafka", "Backend",
                List.of("Apache Kafka"),
                List.of("Microservices", "Java", "Spring Boot", "Distributed Systems"),
                List.of("RabbitMQ", "Event-Driven Architecture", "System Design"));

        // --- FRONTEND ---
        register("JavaScript", "Frontend",
                List.of("JS", "ECMAScript", "ES6", "ES6+", "Vanilla JS"),
                List.of("TypeScript", "React", "Node.js", "HTML", "CSS"),
                List.of("Frontend Development", "Web Development"));

        register("TypeScript", "Frontend",
                List.of("TS"),
                List.of("JavaScript", "React", "Next.js", "Angular", "Node.js"),
                List.of("Frontend Development", "Static Typing", "Java"));

        register("React", "Frontend",
                List.of("React.js", "ReactJS", "React JS"),
                List.of("JavaScript", "TypeScript", "Next.js", "Redux", "HTML", "CSS", "Tailwind CSS"),
                List.of("Vue.js", "Angular", "Frontend Development", "React Native"));

        register("Next.js", "Frontend",
                List.of("Next", "NextJS", "Next JS"),
                List.of("React", "TypeScript", "JavaScript", "Tailwind CSS", "Node.js"),
                List.of("Frontend Development", "Full-Stack Development"));

        register("Angular", "Frontend",
                List.of("AngularJS", "Angular 2+"),
                List.of("TypeScript", "JavaScript", "HTML", "CSS", "REST APIs"),
                List.of("React", "Vue.js", "Frontend Development"));

        register("Vue.js", "Frontend",
                List.of("Vue", "VueJS", "Vue JS"),
                List.of("JavaScript", "TypeScript", "HTML", "CSS"),
                List.of("React", "Angular", "Frontend Development"));

        register("HTML", "Frontend",
                List.of("HTML5", "HTML 5"),
                List.of("CSS", "JavaScript", "React"),
                List.of("Frontend Development", "Web Accessibility"));

        register("CSS", "Frontend",
                List.of("CSS3", "CSS 3", "SCSS", "Sass"),
                List.of("HTML", "Tailwind CSS", "JavaScript", "React"),
                List.of("Frontend Development", "Responsive Design", "UI/UX Design"));

        register("Tailwind CSS", "Frontend",
                List.of("Tailwind", "TailwindCSS"),
                List.of("CSS", "HTML", "React", "Next.js"),
                List.of("Bootstrap", "Frontend Development", "Responsive Design"));

        register("Redux", "Frontend",
                List.of("Redux Toolkit", "RTK"),
                List.of("React", "JavaScript", "TypeScript"),
                List.of("State Management", "Frontend Development"));

        // --- DATABASES ---
        register("SQL", "Databases",
                List.of("Structured Query Language", "RDBMS", "Relational Databases"),
                List.of("MySQL", "PostgreSQL", "Oracle SQL", "Database Design"),
                List.of("Data Analysis", "Data Modeling", "Backend Development"));

        register("MySQL", "Databases",
                List.of("My SQL"),
                List.of("SQL", "Spring Data JPA", "Database Design"),
                List.of("PostgreSQL", "Oracle SQL", "SQLite"));

        register("PostgreSQL", "Databases",
                List.of("Postgres", "PostGreSQL", "PSQL"),
                List.of("SQL", "Database Design", "Spring Data JPA"),
                List.of("MySQL", "Oracle SQL", "Data Modeling"));

        register("MongoDB", "Databases",
                List.of("Mongo", "Mongo DB"),
                List.of("Node.js", "Express.js", "NoSQL"),
                List.of("Database Design", "Redis", "Firebase"));

        register("Redis", "Databases",
                List.of("Redis Cache"),
                List.of("Microservices", "System Design", "Spring Boot", "Node.js"),
                List.of("Caching", "NoSQL", "Distributed Systems"));

        register("Firebase", "Databases",
                List.of("Firestore", "Google Firebase"),
                List.of("React", "Flutter", "Android", "NoSQL"),
                List.of("MongoDB", "Cloud Architecture"));

        // --- CLOUD & DEVOPS ---
        register("Docker", "Cloud & DevOps",
                List.of("Docker Compose", "Containers", "Containerization"),
                List.of("Kubernetes", "Linux", "CI/CD", "AWS", "Microservices"),
                List.of("DevOps", "Cloud Architecture"));

        register("Kubernetes", "Cloud & DevOps",
                List.of("K8s", "K8"),
                List.of("Docker", "Microservices", "AWS", "Linux", "CI/CD"),
                List.of("DevOps", "Cloud Architecture", "Distributed Systems"));

        register("AWS", "Cloud & DevOps",
                List.of("Amazon Web Services", "AWS EC2", "AWS S3", "AWS Lambda"),
                List.of("Docker", "Kubernetes", "Linux", "CI/CD", "Terraform"),
                List.of("GCP", "Azure", "Cloud Architecture", "DevOps"));

        register("GCP", "Cloud & DevOps",
                List.of("Google Cloud", "Google Cloud Platform"),
                List.of("Docker", "Kubernetes", "Linux", "CI/CD"),
                List.of("AWS", "Azure", "Cloud Architecture"));

        register("Azure", "Cloud & DevOps",
                List.of("Microsoft Azure"),
                List.of("Docker", "Kubernetes", "CI/CD", "C#"),
                List.of("AWS", "GCP", "Cloud Architecture"));

        register("Git", "Cloud & DevOps",
                List.of("GitHub", "GitLab", "Version Control", "Git/GitHub"),
                List.of("CI/CD", "Linux"),
                List.of("Collaborative Development", "DevOps"));

        register("CI/CD", "Cloud & DevOps",
                List.of("CICD", "GitHub Actions", "Jenkins", "CI CD"),
                List.of("Git", "Docker", "Kubernetes", "AWS"),
                List.of("DevOps", "Automation"));

        register("Linux", "Cloud & DevOps",
                List.of("Ubuntu", "Unix", "Bash", "Shell Scripting"),
                List.of("Docker", "Kubernetes", "Git", "Computer Networks"),
                List.of("DevOps", "System Administration", "Embedded Linux"));

        // --- DATA & AI/ML ---
        register("Machine Learning", "Data & AI/ML",
                List.of("ML", "Scikit-Learn", "Sklearn"),
                List.of("Python", "Deep Learning", "Pandas", "NumPy", "Data Science"),
                List.of("Data Analysis", "NLP", "Statistics"));

        register("Deep Learning", "Data & AI/ML",
                List.of("DL", "Neural Networks", "PyTorch", "TensorFlow", "Keras"),
                List.of("Python", "Machine Learning", "NLP", "Computer Vision"),
                List.of("AI Engineering", "Data Science"));

        register("Data Science", "Data & AI/ML",
                List.of("Data Analytics", "Analytics"),
                List.of("Python", "SQL", "Pandas", "NumPy", "Machine Learning", "Power BI"),
                List.of("Statistics", "Data Visualization", "Business Intelligence"));

        register("Pandas", "Data & AI/ML",
                List.of("Python Pandas"),
                List.of("Python", "NumPy", "Data Science", "Machine Learning"),
                List.of("SQL", "Data Analysis"));

        register("NumPy", "Data & AI/ML",
                List.of("Numpy"),
                List.of("Python", "Pandas", "Machine Learning", "Deep Learning"),
                List.of("Linear Algebra", "Data Analysis"));

        register("NLP", "Data & AI/ML",
                List.of("Natural Language Processing", "LLMs", "Generative AI", "GenAI", "LangChain", "RAG"),
                List.of("Python", "Deep Learning", "Machine Learning"),
                List.of("AI Engineering", "Information Retrieval"));

        register("Power BI", "Data & AI/ML",
                List.of("PowerBI", "Tableau"),
                List.of("SQL", "Data Science", "Excel"),
                List.of("Data Visualization", "Business Intelligence"));

        // --- CORE CS & SYSTEMS ---
        register("Data Structures & Algorithms", "Core CS & Systems",
                List.of("DSA", "Data Structures", "Algorithms", "Problem Solving", "Competitive Programming"),
                List.of("Java", "C++", "Python", "Object-Oriented Programming"),
                List.of("System Design", "Analytical Thinking"));

        register("C++", "Core CS & Systems",
                List.of("CPP", "C Plus Plus", "Modern C++"),
                List.of("C", "Data Structures & Algorithms", "Object-Oriented Programming", "Operating Systems"),
                List.of("Java", "Rust", "Embedded C", "Systems Programming"));

        register("C", "Core CS & Systems",
                List.of("C Language", "ANSI C"),
                List.of("C++", "Embedded C", "Operating Systems", "Data Structures & Algorithms"),
                List.of("Systems Programming", "Microcontrollers"));

        register("Object-Oriented Programming", "Core CS & Systems",
                List.of("OOP", "OOPS", "OOPs"),
                List.of("Java", "C++", "C#", "System Design"),
                List.of("Software Architecture", "Design Patterns"));

        register("System Design", "Core CS & Systems",
                List.of("HLD", "LLD", "High Level Design", "Low Level Design", "Software Architecture"),
                List.of("Microservices", "Redis", "Kafka", "Database Design", "Distributed Systems"),
                List.of("Backend Development", "Cloud Architecture"));

        register("Operating Systems", "Core CS & Systems",
                List.of("OS"),
                List.of("Linux", "C", "C++", "Computer Networks"),
                List.of("Systems Programming", "Concurrency"));

        register("Computer Networks", "Core CS & Systems",
                List.of("CN", "Networking", "TCP/IP"),
                List.of("Linux", "Operating Systems", "REST APIs"),
                List.of("Cloud Architecture", "Web Security"));

        // --- MOBILE ---
        register("Flutter", "Mobile",
                List.of("Dart", "Flutter/Dart"),
                List.of("Firebase", "REST APIs", "Android"),
                List.of("React Native", "Mobile Development"));

        register("React Native", "Mobile",
                List.of("ReactNative"),
                List.of("React", "JavaScript", "TypeScript", "REST APIs"),
                List.of("Flutter", "Android", "Mobile Development"));

        register("Android", "Mobile",
                List.of("Android Development", "Android SDK", "Jetpack Compose"),
                List.of("Kotlin", "Java", "Firebase", "REST APIs"),
                List.of("Flutter", "React Native", "Mobile Development"));

        register("Kotlin", "Mobile",
                List.of("Kotlin Android"),
                List.of("Android", "Java", "Spring Boot"),
                List.of("Mobile Development", "Object-Oriented Programming"));

        // --- EMBEDDED & ELECTRONICS (ECE / CORE) ---
        register("Embedded C", "Embedded & Electronics",
                List.of("Embedded Systems", "Firmware"),
                List.of("C", "C++", "Microcontrollers", "IoT", "RTOS"),
                List.of("Systems Programming", "Hardware Interfacing"));

        register("Microcontrollers", "Embedded & Electronics",
                List.of("ESP32", "Arduino", "STM32", "ARM Cortex", "MCU"),
                List.of("Embedded C", "C", "IoT", "RTOS"),
                List.of("Digital Electronics", "Hardware Prototyping"));

        register("IoT", "Embedded & Electronics",
                List.of("Internet of Things", "MQTT"),
                List.of("Microcontrollers", "Embedded C", "Python", "REST APIs"),
                List.of("Edge Computing", "Networking"));

        register("Verilog", "Embedded & Electronics",
                List.of("SystemVerilog", "VHDL", "RTL Design", "VLSI"),
                List.of("Digital Electronics", "FPGA"),
                List.of("Hardware Verification", "Computer Architecture"));

        register("MATLAB", "Embedded & Electronics",
                List.of("Simulink", "MATLAB/Simulink"),
                List.of("Python", "Signal Processing"),
                List.of("Data Analysis", "Numerical Modeling"));

        // --- TESTING & QA ---
        register("JUnit", "Testing & QA",
                List.of("JUnit 5", "Mockito", "Unit Testing"),
                List.of("Java", "Spring Boot", "Maven"),
                List.of("Test Automation", "Software Quality"));

        register("Selenium", "Testing & QA",
                List.of("Playwright", "Cypress", "Automation Testing"),
                List.of("Java", "JavaScript", "Python", "REST APIs"),
                List.of("Test Automation", "QA Engineering"));

        register("Postman", "Testing & QA",
                List.of("API Testing"),
                List.of("REST APIs", "GraphQL"),
                List.of("QA Engineering", "Backend Development"));
    }

    /**
     * Normalizes a raw skill name into its canonical Placelyt display name.
     * Unknown skills are trimmed and returned as-is.
     */
    public String normalize(String rawSkill) {
        if (rawSkill == null || rawSkill.isBlank()) {
            return "";
        }
        String trimmed = rawSkill.trim();
        SkillSpec spec = byKey.get(canonicalKey(trimmed));
        return spec != null ? spec.canonicalName : trimmed;
    }

    /**
     * Returns true when two skill strings resolve to the same canonical skill
     * (e.g. "React.js" and "React", or "Postgres" and "PostgreSQL").
     */
    public boolean areCanonicallyEqual(String skillA, String skillB) {
        if (skillA == null || skillB == null) {
            return false;
        }
        String normA = normalize(skillA);
        String normB = normalize(skillB);
        if (normA.isBlank() || normB.isBlank()) {
            return false;
        }
        return normA.equalsIgnoreCase(normB);
    }

    public String getCluster(String rawSkill) {
        SkillSpec spec = findSpec(rawSkill);
        return spec != null ? spec.cluster : DEFAULT_CLUSTER;
    }

    public List<String> getAliases(String rawSkill) {
        SkillSpec spec = findSpec(rawSkill);
        return spec != null ? new ArrayList<>(spec.aliases) : List.of();
    }

    public List<String> getRelatedSkills(String rawSkill) {
        SkillSpec spec = findSpec(rawSkill);
        return spec != null ? new ArrayList<>(spec.relatedSkills) : List.of();
    }

    public List<String> getTransferableSkills(String rawSkill) {
        SkillSpec spec = findSpec(rawSkill);
        return spec != null ? new ArrayList<>(spec.transferableSkills) : List.of();
    }

    public SkillNormalizationResponse inspectSkill(String rawSkill) {
        String safeInput = rawSkill == null ? "" : rawSkill.trim();
        String canonical = normalize(safeInput);
        return new SkillNormalizationResponse(
                safeInput,
                canonical,
                getCluster(safeInput),
                getAliases(safeInput),
                getRelatedSkills(safeInput),
                getTransferableSkills(safeInput)
        );
    }

    /**
     * Finds the strongest deterministic related or transferable match for a required skill
     * that is NOT already an exact/canonical match.
     */
    public Optional<RelatedSkillMatch> findRelatedMatch(
            String requiredSkill,
            List<String> userSkillNames) {

        if (requiredSkill == null || requiredSkill.isBlank()
                || userSkillNames == null || userSkillNames.isEmpty()) {
            return Optional.empty();
        }

        String reqCanonical = normalize(requiredSkill);
        SkillSpec reqSpec = findSpec(reqCanonical);

        // Pass 1: Direct RELATED link (either direction: user skill -> req skill OR req skill -> user skill)
        for (String userSkill : userSkillNames) {
            if (userSkill == null || userSkill.isBlank()) {
                continue;
            }
            if (areCanonicallyEqual(reqCanonical, userSkill)) {
                return Optional.empty(); // Already exact/canonical match
            }

            String userCanonical = normalize(userSkill);
            SkillSpec userSpec = findSpec(userCanonical);

            boolean isRelated = false;
            if (userSpec != null && containsIgnoreCase(userSpec.relatedSkills, reqCanonical)) {
                isRelated = true;
            } else if (reqSpec != null && containsIgnoreCase(reqSpec.relatedSkills, userCanonical)) {
                isRelated = true;
            }

            if (isRelated) {
                return Optional.of(new RelatedSkillMatch(
                        requiredSkill.trim(),
                        userCanonical,
                        "RELATED",
                        getCluster(reqCanonical),
                        RELATED_CONFIDENCE
                ));
            }
        }

        // Pass 2: TRANSFERABLE link (either direction)
        for (String userSkill : userSkillNames) {
            if (userSkill == null || userSkill.isBlank()) {
                continue;
            }

            String userCanonical = normalize(userSkill);
            SkillSpec userSpec = findSpec(userCanonical);

            boolean isTransferable = false;
            if (userSpec != null && containsIgnoreCase(userSpec.transferableSkills, reqCanonical)) {
                isTransferable = true;
            } else if (reqSpec != null && containsIgnoreCase(reqSpec.transferableSkills, userCanonical)) {
                isTransferable = true;
            }

            if (isTransferable) {
                return Optional.of(new RelatedSkillMatch(
                        requiredSkill.trim(),
                        userCanonical,
                        "TRANSFERABLE",
                        getCluster(reqCanonical),
                        TRANSFERABLE_CONFIDENCE
                ));
            }
        }

        return Optional.empty();
    }

    /**
     * Groups a student's skills into domain clusters and computes high-signal
     * suggested next skills & transferable capabilities.
     */
    public StudentSkillIntelligenceResponse analyzeStudentStack(List<String> rawUserSkills) {
        if (rawUserSkills == null || rawUserSkills.isEmpty()) {
            return new StudentSkillIntelligenceResponse();
        }

        LinkedHashSet<String> normalizedSet = new LinkedHashSet<>();
        Map<String, LinkedHashSet<String>> clusterMap = new LinkedHashMap<>();

        for (String raw : rawUserSkills) {
            if (raw == null || raw.isBlank()) {
                continue;
            }
            String canonical = normalize(raw);
            normalizedSet.add(canonical);
            String cluster = getCluster(canonical);
            clusterMap.computeIfAbsent(cluster, k -> new LinkedHashSet<>()).add(canonical);
        }

        Set<String> ownedLower = new HashSet<>();
        for (String s : normalizedSet) {
            ownedLower.add(s.toLowerCase(Locale.ROOT));
        }

        Map<String, Integer> relatedFreq = new LinkedHashMap<>();
        Map<String, Integer> transferableFreq = new LinkedHashMap<>();

        for (String skill : normalizedSet) {
            for (String rel : getRelatedSkills(skill)) {
                if (!ownedLower.contains(rel.toLowerCase(Locale.ROOT))) {
                    relatedFreq.merge(rel, 1, Integer::sum);
                }
            }
            for (String tr : getTransferableSkills(skill)) {
                if (!ownedLower.contains(tr.toLowerCase(Locale.ROOT))) {
                    transferableFreq.merge(tr, 1, Integer::sum);
                }
            }
        }

        List<String> suggestedNext = relatedFreq.entrySet().stream()
                .sorted(Map.Entry.<String, Integer>comparingByValue().reversed())
                .limit(8)
                .map(Map.Entry::getKey)
                .toList();

        List<String> transferableCaps = transferableFreq.entrySet().stream()
                .sorted(Map.Entry.<String, Integer>comparingByValue().reversed())
                .limit(8)
                .map(Map.Entry::getKey)
                .toList();

        List<StudentSkillIntelligenceResponse.SkillClusterGroup> clusterGroups = clusterMap.entrySet().stream()
                .sorted((a, b) -> Integer.compare(b.getValue().size(), a.getValue().size()))
                .map(e -> new StudentSkillIntelligenceResponse.SkillClusterGroup(
                        e.getKey(),
                        new ArrayList<>(e.getValue())
                ))
                .toList();

        return new StudentSkillIntelligenceResponse(
                new ArrayList<>(normalizedSet),
                clusterGroups,
                suggestedNext,
                transferableCaps
        );
    }

    private static final Set<String> CASE_SENSITIVE_SHORT_TERMS = Set.of(
            "c", "r", "go", "next", "express", "spring", "node", "rust", "swift", "py", "js", "ts"
    );

    /**
     * Scans free-form text (such as a parsed resume or job description) and extracts
     * all recognized canonical skills from the Placelyt taxonomy without false-positive
     * substring matches (e.g., "Java" won't match "JavaScript", "go" won't match "good").
     */
    public List<String> extractSkillsFromText(String text) {
        if (text == null || text.isBlank()) {
            return List.of();
        }

        LinkedHashSet<String> found = new LinkedHashSet<>();

        for (SkillSpec spec : byCanonicalLower.values()) {
            if (matchesAnyTerm(text, spec)) {
                found.add(spec.canonicalName);
            }
        }

        return new ArrayList<>(found);
    }

    private boolean matchesAnyTerm(String text, SkillSpec spec) {
        if (matchesTermInText(text, spec.canonicalName)) {
            return true;
        }
        for (String alias : spec.aliases) {
            if (matchesTermInText(text, alias)) {
                return true;
            }
        }
        return false;
    }

    private boolean matchesTermInText(String text, String term) {
        if (term == null || term.isBlank()) {
            return false;
        }
        String trimmed = term.trim();
        String lower = trimmed.toLowerCase(Locale.ROOT);
        boolean caseSensitive = CASE_SENSITIVE_SHORT_TERMS.contains(lower);

        String quoted = Pattern.quote(trimmed);
        // Use boundary guards that also treat '+', '#', and '.' as part of technical tokens
        String regex = "(?<![A-Za-z0-9+#.])" + quoted + "(?![A-Za-z0-9+#])";
        int flags = caseSensitive ? 0 : Pattern.CASE_INSENSITIVE;
        return Pattern.compile(regex, flags).matcher(text).find();
    }

    private SkillSpec findSpec(String rawSkill) {
        if (rawSkill == null || rawSkill.isBlank()) {
            return null;
        }
        String trimmed = rawSkill.trim();
        SkillSpec spec = byKey.get(canonicalKey(trimmed));
        if (spec != null) {
            return spec;
        }
        return byCanonicalLower.get(trimmed.toLowerCase(Locale.ROOT));
    }

    private boolean containsIgnoreCase(List<String> list, String target) {
        for (String item : list) {
            if (item.equalsIgnoreCase(target)) {
                return true;
            }
        }
        return false;
    }

    /**
     * Aggressive key normalization for alias lookup:
     * preserves '+' and '#' (so C, C++, C# stay distinct) while removing spaces, dots, hyphens, slashes.
     */
    private String canonicalKey(String raw) {
        String lower = raw.trim().toLowerCase(Locale.ROOT);
        StringBuilder sb = new StringBuilder(lower.length());
        for (int i = 0; i < lower.length(); i++) {
            char c = lower.charAt(i);
            if (Character.isLetterOrDigit(c) || c == '+' || c == '#') {
                sb.append(c);
            }
        }
        return sb.toString();
    }
}
