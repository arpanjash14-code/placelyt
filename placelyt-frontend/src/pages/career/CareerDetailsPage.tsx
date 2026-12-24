import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Compass,
  FolderGit2,
  RefreshCw,
  Sparkles,
  Target,
} from 'lucide-react'

import { useAuth } from '../../context/useAuth'
import {
  getCareerGuidance,
  getCareerPathAIExplanation,
  getCareerPathAlternatives,
  getCareerPaths,
} from '../../services/career/careerService'

import type {
  CareerAIResponse,
  CareerGuidance,
  CareerPath,
  CareerPathAlternative,
} from '../../types/career'

import './CareerDetailsPage.css'

function CareerDetailsPage() {
  const { careerId } = useParams<{ careerId: string }>()
  const { user } = useAuth()

  const parsedCareerId = Number(careerId)
  const isValidId = Number.isInteger(parsedCareerId) && parsedCareerId > 0

  const [career, setCareer] = useState<CareerPath | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)

  const [aiExplanation, setAiExplanation] = useState<CareerAIResponse | null>(
    null,
  )
  const [aiLoading, setAiLoading] = useState(false)
  const [aiError, setAiError] = useState(false)

  const [guidance, setGuidance] = useState<CareerGuidance | null>(null)
  const [guidanceLoading, setGuidanceLoading] = useState(false)
  const [guidanceError, setGuidanceError] = useState('')

  const [alternatives, setAlternatives] = useState<
    CareerPathAlternative[] | null
  >(null)
  const [alternativesLoading, setAlternativesLoading] = useState(false)
  const [alternativesError, setAlternativesError] = useState('')

  useEffect(() => {
    if (!user || !isValidId) {
      setLoading(false)
      return
    }

    let isMounted = true

    const loadDeterministicCareer = async () => {
      try {
        setLoading(true)
        setError('')
        setAiExplanation(null)
        setAiError(false)
        setGuidance(null)
        setGuidanceError('')
        setAlternatives(null)
        setAlternativesError('')

        const paths = await getCareerPaths(user.id)
        if (!isMounted) return

        const found =
          paths.find((item) => item.careerPathId === parsedCareerId) ?? null
        setCareer(found)
        setLoading(false)

        if (!found) {
          setError('Career path not found.')
          return
        }

        // Load only the primary AI explanation automatically to avoid rate-limit bursts.
        setAiLoading(true)
        try {
          const explanation = await getCareerPathAIExplanation(
            user.id,
            parsedCareerId,
          )
          if (isMounted) {
            setAiExplanation(explanation)
          }
        } catch {
          if (isMounted) {
            setAiError(true)
          }
        } finally {
          if (isMounted) {
            setAiLoading(false)
          }
        }
      } catch {
        if (isMounted) {
          setError('Unable to load this career roadmap. Please try again.')
        }
      } finally {
        if (isMounted) {
          setLoading(false)
        }
      }
    }

    void loadDeterministicCareer()

    return () => {
      isMounted = false
    }
  }, [user, parsedCareerId, isValidId, refreshKey])

  const handleLoadGuidance = async () => {
    if (!user || !isValidId || guidanceLoading) return
    try {
      setGuidanceLoading(true)
      setGuidanceError('')
      const data = await getCareerGuidance(user.id, parsedCareerId)
      setGuidance(data)
    } catch {
      setGuidanceError(
        'Could not generate detailed guidance right now. Please try again in a moment.',
      )
    } finally {
      setGuidanceLoading(false)
    }
  }

  const handleLoadAlternatives = async () => {
    if (!user || !isValidId || alternativesLoading) return
    try {
      setAlternativesLoading(true)
      setAlternativesError('')
      const data = await getCareerPathAlternatives(user.id, parsedCareerId)
      setAlternatives(data)
    } catch {
      setAlternativesError(
        'Could not load alternative paths right now. Please try again in a moment.',
      )
    } finally {
      setAlternativesLoading(false)
    }
  }

  if (!isValidId) {
    return (
      <div className="roadmap-state-card">
        <AlertCircle size={24} />
        <p>Invalid career path identifier.</p>
        <Link to="/career" className="roadmap-btn-secondary">
          <ArrowLeft size={16} />
          Back to Career Paths
        </Link>
      </div>
    )
  }

  if (loading && !career) {
    return (
      <div className="roadmap-state-card">
        <div className="roadmap-spinner" aria-hidden="true" />
        <p>Loading your career roadmap…</p>
      </div>
    )
  }

  if (error || !career) {
    return (
      <div className="roadmap-state-card roadmap-error" role="alert">
        <AlertCircle size={24} />
        <p>{error || 'Career path not found.'}</p>
        <div className="roadmap-state-actions">
          <Link to="/career" className="roadmap-btn-secondary">
            <ArrowLeft size={16} />
            Back to Career Paths
          </Link>
          <button
            type="button"
            className="roadmap-btn-primary"
            onClick={() => setRefreshKey((prev) => prev + 1)}
          >
            <RefreshCw size={15} />
            Retry
          </button>
        </div>
      </div>
    )
  }

  const clampedScore = Math.min(
    100,
    Math.max(0, Math.round(career.readinessScore)),
  )

  return (
    <div className="roadmap-page">
      <div className="roadmap-topbar">
        <Link to="/career" className="roadmap-back-link">
          <ArrowLeft size={16} />
          Back to Career Paths
        </Link>

        <button
          type="button"
          className="roadmap-btn-secondary"
          onClick={() => setRefreshKey((prev) => prev + 1)}
        >
          <RefreshCw size={15} />
          Refresh
        </button>
      </div>

      {/* Hero Readiness Card (Deterministic) */}
      <section className="roadmap-card roadmap-hero">
        <div className="roadmap-hero-head">
          <div>
            <span className="roadmap-eyebrow brand-font">
              <Compass size={14} />
              Career Roadmap
            </span>
            <h1 className="roadmap-title">{career.careerPathName}</h1>
            <p className="roadmap-desc">{career.description}</p>
          </div>

          <div className="roadmap-score-badge">
            <span className="roadmap-score-value">{clampedScore}%</span>
            <span className="roadmap-score-label">Readiness</span>
          </div>
        </div>

        <div className="roadmap-progress-wrap">
          <div className="roadmap-progress-meta">
            <span>Deterministic Skill Readiness</span>
            <span>
              {career.matchedSkills.length} matched ·{' '}
              {career.missingSkills.length} to build
            </span>
          </div>
          <div
            className="roadmap-progress-track"
            role="progressbar"
            aria-valuenow={clampedScore}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className="roadmap-progress-fill"
              style={{ width: `${clampedScore}%` }}
            />
          </div>
        </div>

        <div className="roadmap-skills-grid">
          <div>
            <h3 className="roadmap-subhead">Matched Skills</h3>
            {career.matchedSkills.length > 0 ? (
              <div className="roadmap-chips">
                {career.matchedSkills.map((skill) => (
                  <span className="roadmap-chip chip-matched" key={skill}>
                    <CheckCircle2 size={13} />
                    {skill}
                  </span>
                ))}
              </div>
            ) : (
              <p className="roadmap-empty-text">
                No matched skills yet. Add skills on your Profile page.
              </p>
            )}
          </div>

          <div>
            <h3 className="roadmap-subhead">Skills to Develop</h3>
            {career.missingSkills.length > 0 ? (
              <div className="roadmap-chips">
                {career.missingSkills.map((skill) => (
                  <span className="roadmap-chip chip-missing" key={skill}>
                    {skill}
                  </span>
                ))}
              </div>
            ) : (
              <p className="roadmap-empty-text">
                You already cover all core skills for this track.
              </p>
            )}
          </div>
        </div>
      </section>

      {/* AI Career Advisor Summary (Selective Glassmorphism) */}
      <section className="roadmap-card glass-surface roadmap-ai-card">
        <div className="roadmap-section-head">
          <Sparkles size={18} className="icon-teal" />
          <h2>AI Career Advisor</h2>
        </div>

        {aiLoading ? (
          <div className="roadmap-inline-loading">
            <div className="roadmap-spinner" aria-hidden="true" />
            <span>Generating personalized career explanation…</span>
          </div>
        ) : aiExplanation ? (
          <div className="roadmap-ai-body">
            <p className="roadmap-ai-summary">{aiExplanation.summary}</p>
            {aiExplanation.whyRelevant && (
              <div className="roadmap-ai-block">
                <h3>Why this path fits you</h3>
                <p>{aiExplanation.whyRelevant}</p>
              </div>
            )}
            {aiExplanation.nextSteps?.length > 0 && (
              <div className="roadmap-steps-block">
                <h3>Recommended Next Steps</h3>
                <ol className="roadmap-step-list">
                  {aiExplanation.nextSteps.map((step, index) => (
                    <li key={index}>{step}</li>
                  ))}
                </ol>
              </div>
            )}
          </div>
        ) : (
          <div className="roadmap-fallback-row">
            <p className="roadmap-empty-text">
              {aiError
                ? 'AI advisor insights are temporarily unavailable—your deterministic readiness score and skill gaps above are up to date.'
                : 'No AI explanation available for this career path yet.'}
            </p>
            <button
              type="button"
              className="roadmap-btn-secondary"
              onClick={() => setRefreshKey((prev) => prev + 1)}
            >
              <RefreshCw size={14} />
              Retry AI Advisor
            </button>
          </div>
        )}
      </section>

      {/* On-Demand Deep Dive Controls */}
      <section className="roadmap-action-strip">
        <button
          type="button"
          className="roadmap-btn-primary"
          onClick={handleLoadGuidance}
          disabled={guidanceLoading}
        >
          <BookOpen size={16} />
          {guidanceLoading
            ? 'Loading Learning & Project Plan…'
            : guidance
              ? 'Refresh Learning & Project Plan'
              : 'Generate Learning & Project Plan'}
        </button>

        <button
          type="button"
          className="roadmap-btn-secondary"
          onClick={handleLoadAlternatives}
          disabled={alternativesLoading}
        >
          <Compass size={16} />
          {alternativesLoading
            ? 'Finding Alternative Paths…'
            : alternatives
              ? 'Refresh Alternative Paths'
              : 'Explore Alternative Paths'}
        </button>
      </section>

      {guidanceError && (
        <p className="roadmap-inline-error" role="alert">
          {guidanceError}
        </p>
      )}

      {/* Learning & Project Areas */}
      {guidance && (
        <section className="roadmap-two-col">
          <article className="roadmap-card">
            <div className="roadmap-section-head">
              <BookOpen size={18} className="icon-blue" />
              <h2>Learning Focus</h2>
            </div>

            {guidance.learningAreas?.length > 0 ? (
              <div className="roadmap-items">
                {guidance.learningAreas.map((item, idx) => (
                  <div className="roadmap-item" key={`${item.area}-${idx}`}>
                    <h3>{item.area}</h3>
                    {item.reason && <p>{item.reason}</p>}
                    {item.relatedSkills?.length > 0 && (
                      <div className="roadmap-chips">
                        {item.relatedSkills.map((skill) => (
                          <span className="roadmap-chip" key={skill}>
                            {skill}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="roadmap-empty-text">
                No specific learning areas listed yet.
              </p>
            )}
          </article>

          <article className="roadmap-card">
            <div className="roadmap-section-head">
              <FolderGit2 size={18} className="icon-teal" />
              <h2>Project Ideas</h2>
            </div>

            {guidance.projectAreas?.length > 0 ? (
              <div className="roadmap-items">
                {guidance.projectAreas.map((project, idx) => (
                  <div className="roadmap-item" key={`${project.area}-${idx}`}>
                    <h3>{project.area}</h3>
                    {project.reason && <p>{project.reason}</p>}
                    {project.relatedSkills?.length > 0 && (
                      <div className="roadmap-chips">
                        {project.relatedSkills.map((skill) => (
                          <span className="roadmap-chip" key={skill}>
                            {skill}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="roadmap-empty-text">
                No project recommendations listed yet.
              </p>
            )}
          </article>
        </section>
      )}

      {/* Short-Term & Long-Term Timeline */}
      {guidance &&
        ((guidance.shortTermGuidance?.length ?? 0) > 0 ||
          (guidance.longTermGuidance?.length ?? 0) > 0) && (
          <section className="roadmap-two-col">
            <article className="roadmap-card">
              <div className="roadmap-section-head">
                <Target size={18} className="icon-blue" />
                <h2>Short-Term Plan</h2>
              </div>
              <ul className="roadmap-bullet-list">
                {guidance.shortTermGuidance.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </article>

            <article className="roadmap-card">
              <div className="roadmap-section-head">
                <Compass size={18} className="icon-teal" />
                <h2>Long-Term Trajectory</h2>
              </div>
              <ul className="roadmap-bullet-list">
                {guidance.longTermGuidance.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </article>
          </section>
        )}

      {alternativesError && (
        <p className="roadmap-inline-error" role="alert">
          {alternativesError}
        </p>
      )}

      {/* Alternative Career Paths */}
      {alternatives && (
        <section className="roadmap-card">
          <div className="roadmap-section-head">
            <h2>Alternative Paths</h2>
          </div>

          {alternatives.length > 0 ? (
            <div className="roadmap-alt-grid">
              {alternatives.map((alt, idx) => (
                <article
                  className="roadmap-alt-card"
                  key={`${alt.careerPathName}-${idx}`}
                >
                  <div className="roadmap-alt-head">
                    <h3>{alt.careerPathName}</h3>
                    <span className="roadmap-alt-score">
                      {Math.round(alt.readinessScore)}%
                    </span>
                  </div>
                  <p>{alt.whyAlternative}</p>
                </article>
              ))}
            </div>
          ) : (
            <p className="roadmap-empty-text">
              No alternative paths found for this track.
            </p>
          )}
        </section>
      )}
    </div>
  )
}

export default CareerDetailsPage
