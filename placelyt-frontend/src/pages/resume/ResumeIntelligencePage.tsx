import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  ArrowRight,
  Briefcase,
  CheckCircle2,
  FileText,
  Layers,
  Loader2,
  PlusCircle,
  Sparkles,
  Target,
  Upload,
  Wand2,
} from 'lucide-react'
import { getAllJobs } from '../../services/job/jobService'
import {
  analyzeResumePdf,
  analyzeResumeText,
  compareResumeWithJob,
  enrichProfileFromResume,
} from '../../services/resume/resumeService'
import type { Job } from '../../types/job'
import type {
  ResumeAnalysisResponse,
  ResumeJobFitResponse,
} from '../../types/resume'
import './ResumeIntelligencePage.css'

const MAX_PDF_BYTES = 1024 * 1024 // 1 MB

const SAMPLE_RESUME_TEXT = `Arpan Jash
arpan.jash@example.com | +91 98765 43210 | GitHub: arpanjash | LinkedIn: arpanjash

EDUCATION
B.Tech in Electronics and Communication Engineering (2023 - 2027)
CGPA: 8.65 / 10

TECHNICAL SKILLS
Languages: Java, TypeScript, JavaScript, SQL
Frameworks: Spring Boot, React.js, Spring Data JPA, Spring Security
Databases & Tools: MySQL, PostgreSQL, Docker, Git, REST APIs, Maven

PROJECTS
Placelyt — Student Placement & Career Intelligence Platform
- Architected a Spring Boot & React full-stack platform with 290+ automated tests and JWT role-based security.
- Built hybrid deterministic + semantic job matching and a grounded RAG Career Advisor, improving match relevance by 35%.
- Designed a pluggable document verification pipeline handling 1 MB PDFs with zero database BLOB overhead.

EXPERIENCE
Software Engineering Intern
- Optimized MySQL indexing and API response caching, reducing p95 endpoint latency by 40% across 15+ endpoints.`

type InputMode = 'pdf' | 'text'

function getScoreTone(score: number): 'high' | 'mid' | 'low' {
  if (score >= 75) return 'high'
  if (score >= 50) return 'mid'
  return 'low'
}

function extractApiError(err: unknown, fallback: string): string {
  if (err && typeof err === 'object' && 'response' in err) {
    const resp = (err as { response?: { data?: { message?: string; error?: string } } }).response
    if (resp?.data?.message) return resp.data.message
    if (resp?.data?.error) return resp.data.error
  }
  if (err instanceof Error && err.message) return err.message
  return fallback
}

function ResumeIntelligencePage() {
  const [inputMode, setInputMode] = useState<InputMode>('pdf')
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [pastedText, setPastedText] = useState('')
  const [dragActive, setDragActive] = useState(false)

  const [jobs, setJobs] = useState<Job[]>([])
  const [selectedJobId, setSelectedJobId] = useState<string>('')

  const [analysis, setAnalysis] = useState<ResumeAnalysisResponse | null>(null)
  const [jobFit, setJobFit] = useState<ResumeJobFitResponse | null>(null)

  const [analyzing, setAnalyzing] = useState(false)
  const [comparing, setComparing] = useState(false)
  const [enriching, setEnriching] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [selectedNewSkills, setSelectedNewSkills] = useState<string[]>([])
  const [enrichBanner, setEnrichBanner] = useState<string | null>(null)

  const fileInputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    let active = true
    getAllJobs()
      .then((data) => {
        if (active) setJobs(Array.isArray(data) ? data : [])
      })
      .catch(() => {
        if (active) setJobs([])
      })
    return () => {
      active = false
    }
  }, [])

  const handleFileSelect = (file: File | null) => {
    setError(null)
    if (!file) {
      setSelectedFile(null)
      return
    }
    if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
      setError('Please upload a text-based PDF (.pdf) resume.')
      return
    }
    if (file.size > MAX_PDF_BYTES) {
      setError('Resume PDF exceeds the 1 MB limit. Please compress it and try again.')
      return
    }
    setSelectedFile(file)
  }

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setDragActive(false)
    const dropped = e.dataTransfer.files?.[0] ?? null
    handleFileSelect(dropped)
  }

  const handleAnalyze = async () => {
    setError(null)
    setEnrichBanner(null)
    const targetJob = selectedJobId ? Number(selectedJobId) : null

    if (inputMode === 'pdf' && !selectedFile) {
      setError('Choose a PDF resume first, or switch to Paste Text to try a sample.')
      return
    }
    if (inputMode === 'text' && pastedText.trim().length < 40) {
      setError('Paste at least a short resume (40+ characters) or load the sample resume.')
      return
    }

    setAnalyzing(true)
    try {
      const result =
        inputMode === 'pdf' && selectedFile
          ? await analyzeResumePdf(selectedFile, targetJob)
          : await analyzeResumeText(pastedText, 'pasted-resume.txt', targetJob)

      setAnalysis(result)
      setJobFit(result.jobComparison ?? null)
      setSelectedNewSkills(result.newSkillsForProfile ?? [])
    } catch (err) {
      setError(extractApiError(err, 'Failed to analyze resume. Please try again.'))
    } finally {
      setAnalyzing(false)
    }
  }

  const handleCompareJob = async (jobIdStr: string) => {
    setSelectedJobId(jobIdStr)
    if (!analysis?.extractedText || !jobIdStr) {
      setJobFit(null)
      return
    }
    setError(null)
    setComparing(true)
    try {
      const fit = await compareResumeWithJob(analysis.extractedText, Number(jobIdStr))
      setJobFit(fit)
    } catch (err) {
      setError(extractApiError(err, 'Could not compare resume with the selected job.'))
    } finally {
      setComparing(false)
    }
  }

  const toggleSkillSelection = (skill: string) => {
    setSelectedNewSkills((prev) =>
      prev.includes(skill) ? prev.filter((s) => s !== skill) : [...prev, skill],
    )
  }

  const handleEnrichProfile = async () => {
    if (selectedNewSkills.length === 0) return
    setEnriching(true)
    setError(null)
    setEnrichBanner(null)
    try {
      const res = await enrichProfileFromResume(selectedNewSkills, 'INTERMEDIATE')
      const addedSet = new Set(res.addedSkills.map((s) => s.toLowerCase()))
      setAnalysis((prev) => {
        if (!prev) return prev
        return {
          ...prev,
          newSkillsForProfile: prev.newSkillsForProfile.filter(
            (s) => !addedSet.has(s.toLowerCase()),
          ),
          alreadyInProfileSkills: [
            ...prev.alreadyInProfileSkills,
            ...res.addedSkills,
          ],
        }
      })
      setSelectedNewSkills([])
      setEnrichBanner(
        res.addedSkills.length > 0
          ? `Added ${res.addedSkills.length} skill${res.addedSkills.length > 1 ? 's' : ''} (${res.addedSkills.join(', ')}) to your profile!`
          : 'All selected skills are already on your profile.',
      )
    } catch (err) {
      setError(extractApiError(err, 'Failed to add skills to your profile.'))
    } finally {
      setEnriching(false)
    }
  }

  const handleLoadSample = () => {
    setInputMode('text')
    setPastedText(SAMPLE_RESUME_TEXT)
    setError(null)
  }

  return (
    <div className="resume-page">
      <header className="resume-header">
        <div>
          <span className="resume-eyebrow">
            <Sparkles size={14} />
            Resume Intelligence
          </span>
          <h1>Analyze your resume &amp; check job fit</h1>
          <p>
            Upload a text-based PDF (max 1 MB) or paste your resume to extract canonical skills,
            audit ATS structure, compare against any Placelyt role, and sync new skills to your
            profile in one click.
          </p>
        </div>
      </header>

      <section className="resume-input-card">
        <div className="resume-input-top">
          <div className="resume-mode-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={inputMode === 'pdf'}
              className={`resume-mode-tab ${inputMode === 'pdf' ? 'active' : ''}`}
              onClick={() => setInputMode('pdf')}
            >
              <Upload size={15} />
              Upload PDF (max 1 MB)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={inputMode === 'text'}
              className={`resume-mode-tab ${inputMode === 'text' ? 'active' : ''}`}
              onClick={() => setInputMode('text')}
            >
              <FileText size={15} />
              Paste Resume Text
            </button>
          </div>

          <button
            type="button"
            className="resume-sample-btn"
            onClick={handleLoadSample}
          >
            <Wand2 size={14} />
            Load Sample Resume
          </button>
        </div>

        {inputMode === 'pdf' ? (
          <div
            className={`resume-dropzone ${dragActive ? 'drag-active' : ''} ${selectedFile ? 'has-file' : ''}`}
            onDragOver={(e) => {
              e.preventDefault()
              setDragActive(true)
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,application/pdf"
              hidden
              onChange={(e) => handleFileSelect(e.target.files?.[0] ?? null)}
            />
            <div className="resume-dropzone-icon">
              <Upload size={22} />
            </div>
            {selectedFile ? (
              <div className="resume-file-picked">
                <strong>{selectedFile.name}</strong>
                <span>{(selectedFile.size / 1024).toFixed(1)} KB · Click to replace</span>
              </div>
            ) : (
              <div className="resume-dropzone-copy">
                <strong>Drop your PDF resume here, or click to browse</strong>
                <span>Text-based PDF exported from LaTeX, Word, or Google Docs · Max 1 MB</span>
              </div>
            )}
          </div>
        ) : (
          <textarea
            className="resume-textarea"
            rows={9}
            value={pastedText}
            onChange={(e) => setPastedText(e.target.value)}
            placeholder="Paste your resume text here (Education, Technical Skills, Projects, Experience)..."
          />
        )}

        <div className="resume-input-footer">
          <div className="resume-job-picker">
            <label htmlFor="resume-target-job">
              <Briefcase size={14} />
              Compare against job (optional)
            </label>
            <select
              id="resume-target-job"
              value={selectedJobId}
              onChange={(e) => setSelectedJobId(e.target.value)}
            >
              <option value="">General ATS &amp; Skill Audit only</option>
              {jobs.map((job) => (
                <option key={job.id} value={String(job.id)}>
                  {job.title} — {job.companyName}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            className="resume-analyze-btn"
            onClick={handleAnalyze}
            disabled={analyzing}
          >
            {analyzing ? (
              <>
                <Loader2 size={16} className="spin" />
                Analyzing Resume...
              </>
            ) : (
              <>
                <Sparkles size={16} />
                Analyze Resume
              </>
            )}
          </button>
        </div>

        {error && (
          <div className="resume-alert error" role="alert">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}
      </section>

      {analysis && (
        <div className="resume-results-grid">
          {/* 1. ATS Hygiene & Section Structure Card */}
          <section className="resume-card">
            <div className="resume-card-head">
              <div>
                <h2>ATS Hygiene &amp; Structure</h2>
                <p className="resume-card-sub">
                  {analysis.fileName} · {analysis.sections.pageCount} page
                  {analysis.sections.pageCount > 1 ? 's' : ''} · {analysis.sections.wordCount} words
                </p>
              </div>
              <div className={`resume-score-badge tone-${getScoreTone(analysis.atsHygieneScore)}`}>
                <span className="score-val">{analysis.atsHygieneScore}</span>
                <span className="score-max">/100</span>
              </div>
            </div>

            <div className="resume-progress-track">
              <div
                className={`resume-progress-fill tone-${getScoreTone(analysis.atsHygieneScore)}`}
                style={{ width: `${analysis.atsHygieneScore}%` }}
              />
            </div>

            <div className="resume-metrics-strip">
              <div className="resume-metric-pill">
                <span>Detected Skills</span>
                <strong>{analysis.extractedSkills.length}</strong>
              </div>
              <div className="resume-metric-pill">
                <span>Impact Metrics</span>
                <strong>{analysis.sections.quantifiedBulletCount}</strong>
              </div>
              <div className="resume-metric-pill">
                <span>CGPA Found</span>
                <strong>
                  {analysis.sections.extractedCgpa !== null
                    ? analysis.sections.extractedCgpa.toFixed(2)
                    : '—'}
                </strong>
              </div>
              <div className="resume-metric-pill">
                <span>Grad Year</span>
                <strong>{analysis.sections.extractedGraduationYear ?? '—'}</strong>
              </div>
            </div>

            <div className="resume-subsection">
              <h3>Sections</h3>
              <div className="resume-chip-row">
                {analysis.sections.detectedSections.map((sec) => (
                  <span key={sec} className="resume-chip chip-ok">
                    <CheckCircle2 size={13} />
                    {sec}
                  </span>
                ))}
                {analysis.sections.missingSections.map((sec) => (
                  <span key={sec} className="resume-chip chip-missing">
                    Missing: {sec}
                  </span>
                ))}
              </div>
            </div>

            <div className="resume-subsection">
              <h3>Contact &amp; Links</h3>
              <div className="resume-chip-row">
                <span className={`resume-chip ${analysis.sections.hasEmail ? 'chip-ok' : 'chip-missing'}`}>
                  Email
                </span>
                <span className={`resume-chip ${analysis.sections.hasPhone ? 'chip-ok' : 'chip-missing'}`}>
                  Phone
                </span>
                <span className={`resume-chip ${analysis.sections.hasGithub ? 'chip-ok' : 'chip-missing'}`}>
                  GitHub
                </span>
                <span className={`resume-chip ${analysis.sections.hasLinkedin ? 'chip-ok' : 'chip-missing'}`}>
                  LinkedIn
                </span>
              </div>
            </div>
          </section>

          {/* 2. Strengths & Priority Fixes (balanced pair with ATS Hygiene) */}
          <section className="resume-card">
            <div className="resume-card-head">
              <div>
                <h2>Strengths &amp; Priority Fixes</h2>
                <p className="resume-card-sub">
                  Grounded audit of your resume structure and impact
                </p>
              </div>
            </div>

            <div className="resume-subsection">
              <h3>What&apos;s Working Well</h3>
              <ul className="resume-bullet-list good">
                {analysis.strengths.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>

            <div className="resume-subsection">
              <h3>High-Impact Improvements</h3>
              <ul className="resume-bullet-list warn">
                {analysis.improvements.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
          </section>

          {/* 3. Extracted Skills & 1-Click Profile Enrichment (Full Width) */}
          <section className="resume-card resume-card-wide">
            <div className="resume-card-head">
              <div>
                <h2>
                  <Layers size={18} />
                  Extracted Skills &amp; Profile Sync
                </h2>
                <p className="resume-card-sub">
                  Normalized via Placelyt&apos;s canonical skill taxonomy
                </p>
              </div>
            </div>

            {analysis.newSkillsForProfile.length > 0 ? (
              <div className="resume-enrich-box">
                <div className="resume-enrich-head">
                  <strong>
                    {analysis.newSkillsForProfile.length} skill
                    {analysis.newSkillsForProfile.length > 1 ? 's' : ''} found on your resume not
                    yet in your Profile
                  </strong>
                  <span>Click chips to select/deselect</span>
                </div>
                <div className="resume-chip-row">
                  {analysis.newSkillsForProfile.map((skill) => {
                    const checked = selectedNewSkills.includes(skill)
                    return (
                      <button
                        key={skill}
                        type="button"
                        className={`resume-select-chip ${checked ? 'selected' : ''}`}
                        onClick={() => toggleSkillSelection(skill)}
                      >
                        <PlusCircle size={13} />
                        {skill}
                      </button>
                    )
                  })}
                </div>
                <button
                  type="button"
                  className="resume-enrich-btn"
                  disabled={enriching || selectedNewSkills.length === 0}
                  onClick={handleEnrichProfile}
                >
                  {enriching ? (
                    <>
                      <Loader2 size={15} className="spin" />
                      Syncing to Profile...
                    </>
                  ) : (
                    <>
                      <PlusCircle size={15} />
                      Add {selectedNewSkills.length} Skill
                      {selectedNewSkills.length === 1 ? '' : 's'} to Profile
                    </>
                  )}
                </button>
              </div>
            ) : (
              <div className="resume-alert success">
                <CheckCircle2 size={16} />
                <span>All extracted resume skills are already synced with your Placelyt profile!</span>
              </div>
            )}

            {enrichBanner && (
              <div className="resume-alert success">
                <CheckCircle2 size={16} />
                <span>
                  {enrichBanner}{' '}
                  <Link to="/profile" className="resume-inline-link">
                    View Profile
                  </Link>
                </span>
              </div>
            )}

            {analysis.skillClusters.length > 0 && (
              <div className="resume-clusters">
                {analysis.skillClusters.map((group) => (
                  <div key={group.clusterName} className="resume-cluster-row">
                    <span className="resume-cluster-label">{group.clusterName}</span>
                    <div className="resume-chip-row">
                      {group.skills.map((s) => (
                        <span
                          key={s}
                          className={`resume-chip ${
                            analysis.alreadyInProfileSkills.includes(s)
                              ? 'chip-synced'
                              : 'chip-neutral'
                          }`}
                        >
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* 3. Resume vs Job Comparison Card (Full Width) */}
          <section className="resume-card resume-card-wide">
            <div className="resume-card-head wrap">
              <div>
                <h2>
                  <Target size={18} />
                  Resume vs. Job Fit Comparison
                </h2>
                <p className="resume-card-sub">
                  Switch jobs anytime to check exact skills, transferable bridges, and missing keywords
                </p>
              </div>
              <div className="resume-inline-job-select">
                <select
                  value={selectedJobId}
                  onChange={(e) => handleCompareJob(e.target.value)}
                  disabled={comparing}
                >
                  <option value="">Select a job to compare...</option>
                  {jobs.map((job) => (
                    <option key={job.id} value={String(job.id)}>
                      {job.title} — {job.companyName}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {comparing && (
              <div className="resume-loading-inline">
                <Loader2 size={16} className="spin" />
                Computing hybrid keyword + semantic job fit...
              </div>
            )}

            {!comparing && !jobFit && (
              <div className="resume-empty-compare">
                Pick any job above to score your resume against its required skills and semantic
                context.
              </div>
            )}

            {!comparing && jobFit && (
              <div className="resume-jobfit-body">
                <div className="resume-jobfit-top">
                  <div>
                    <h3>
                      {jobFit.jobTitle}{' '}
                      <span className="resume-company-muted">@ {jobFit.companyName}</span>
                    </h3>
                    <Link to={`/jobs/${jobFit.jobId}`} className="resume-inline-link">
                      Open Job Details <ArrowRight size={13} />
                    </Link>
                  </div>
                  <div className="resume-fit-scores">
                    <div className={`resume-score-badge tone-${getScoreTone(jobFit.overallFitScore)}`}>
                      <span className="score-val">{jobFit.overallFitScore}%</span>
                      <span className="score-max">Fit</span>
                    </div>
                    <div className="resume-subscores">
                      <span>Keywords: {jobFit.keywordRuleScore}%</span>
                      <span>Semantic: {jobFit.semanticScore}%</span>
                      <span>ATS: {jobFit.hygieneScore}%</span>
                    </div>
                  </div>
                </div>

                <div className="resume-fit-columns">
                  <div>
                    <h4>Matched Skills ({jobFit.matchedSkills.length})</h4>
                    <div className="resume-chip-row">
                      {jobFit.matchedSkills.length > 0 ? (
                        jobFit.matchedSkills.map((s) => (
                          <span key={s} className="resume-chip chip-ok">
                            {s}
                          </span>
                        ))
                      ) : (
                        <span className="resume-muted">No exact matches yet</span>
                      )}
                    </div>
                  </div>

                  <div>
                    <h4>Transferable Bridges ({jobFit.relatedMatchedSkills.length})</h4>
                    <div className="resume-chip-row">
                      {jobFit.relatedMatchedSkills.length > 0 ? (
                        jobFit.relatedMatchedSkills.map((r) => (
                          <span key={r.requiredSkill} className="resume-chip chip-related">
                            {r.requiredSkill} ← {r.matchedViaSkill}
                          </span>
                        ))
                      ) : (
                        <span className="resume-muted">None detected</span>
                      )}
                    </div>
                  </div>

                  <div>
                    <h4>Missing Required Skills ({jobFit.missingSkills.length})</h4>
                    <div className="resume-chip-row">
                      {jobFit.missingSkills.length > 0 ? (
                        jobFit.missingSkills.map((s) => (
                          <span key={s} className="resume-chip chip-missing">
                            {s}
                          </span>
                        ))
                      ) : (
                        <span className="resume-chip chip-ok">All required skills covered!</span>
                      )}
                    </div>
                  </div>
                </div>

                {jobFit.missingKeywords.length > 0 && (
                  <div className="resume-subsection">
                    <h4>Missing Role Keywords</h4>
                    <div className="resume-chip-row">
                      {jobFit.missingKeywords.map((kw) => (
                        <span key={kw} className="resume-chip chip-neutral">
                          {kw}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {jobFit.tailoredRecommendations.length > 0 && (
                  <div className="resume-subsection">
                    <h4>Tailored Recommendations</h4>
                    <ul className="resume-bullet-list">
                      {jobFit.tailoredRecommendations.map((tip, idx) => (
                        <li key={idx}>{tip}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </section>

          {/* 5. Bullet Rewrite Coach (Full Width 3-Column Strip) */}
          <section className="resume-card resume-card-wide">
            <div className="resume-card-head">
              <div>
                <h2>Bullet Rewrite Coach</h2>
                <p className="resume-card-sub">
                  Sharpen impact verbs and metrics for recruiter screening
                </p>
              </div>
            </div>
            <div className="resume-coach-grid">
              {analysis.bulletRewrites.map((tip, idx) => (
                <div key={idx} className="resume-coach-item">
                  <span className="resume-coach-step">Tip {idx + 1}</span>
                  <p>{tip}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  )
}

export default ResumeIntelligencePage
