import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  ArrowRight,
  Building2,
  CheckCircle2,
  Compass,
  Info,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  TrendingUp,
  XCircle,
} from 'lucide-react'
import { useAuth } from '../../context/useAuth'
import { getApplicationsByUser } from '../../services/application/applicationService'
import { getJobRecommendations } from '../../services/recommendation/recommendationService'
import type { Application } from '../../types/application'
import type { JobRecommendation } from '../../types/recommendation'
import './RecommendationsPage.css'

type EligibilityFilter = 'all' | 'eligible'
type SortOption = 'score-desc' | 'eligible-first' | 'company'

const formatStatus = (status: string) =>
  status
    .replaceAll('_', ' ')
    .toLowerCase()
    .replace(/\b\w/g, (char) => char.toUpperCase())

function RecommendationsPage() {
  const { user } = useAuth()

  const [recommendations, setRecommendations] = useState<JobRecommendation[]>(
    [],
  )
  const [applications, setApplications] = useState<Application[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filter, setFilter] = useState<EligibilityFilter>('all')
  const [sortBy, setSortBy] = useState<SortOption>('score-desc')

  const loadRecommendations = async () => {
    if (!user?.id) return

    try {
      setIsLoading(true)
      setError(null)

      const [recData, appsData] = await Promise.all([
        getJobRecommendations(user.id),
        getApplicationsByUser(user.id).catch(() => [] as Application[]),
      ])

      setRecommendations(recData)
      setApplications(appsData)
    } catch (err) {
      console.error('Failed to load recommendations:', err)
      setError('Unable to load job recommendations. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    void loadRecommendations()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id])

  const applicationByJobId = useMemo(() => {
    const map = new Map<number, Application>()
    for (const app of applications) {
      map.set(app.jobId, app)
    }
    return map
  }, [applications])

  const eligibleCount = useMemo(
    () => recommendations.filter((item) => item.eligible).length,
    [recommendations],
  )

  const topMatchScore = useMemo(() => {
    if (recommendations.length === 0) return 0
    return Math.max(...recommendations.map((item) => item.matchScore))
  }, [recommendations])

  const visibleRecommendations = useMemo(() => {
    const filtered =
      filter === 'eligible'
        ? recommendations.filter((item) => item.eligible)
        : recommendations

    return [...filtered].sort((a, b) => {
      switch (sortBy) {
        case 'eligible-first':
          if (a.eligible !== b.eligible) return a.eligible ? -1 : 1
          return b.matchScore - a.matchScore
        case 'company':
          return a.companyName.localeCompare(b.companyName)
        case 'score-desc':
        default:
          return b.matchScore - a.matchScore
      }
    })
  }, [recommendations, filter, sortBy])

  if (isLoading) {
    return (
      <main className="recommendations-page">
        <header className="recommendations-header">
          <div>
            <h1>Job Recommendations</h1>
            <p>Deterministic role matches ranked by your profile and skills.</p>
          </div>
        </header>
        <div
          className="rec-skeleton-grid"
          aria-busy="true"
          aria-label="Loading recommendations"
        >
          <div className="rec-skeleton-card" />
          <div className="rec-skeleton-card" />
        </div>
      </main>
    )
  }

  if (error) {
    return (
      <main className="recommendations-page">
        <div
          className="recommendations-state recommendations-error"
          role="alert"
        >
          <AlertCircle size={28} />
          <h2>Couldn&apos;t load recommendations</h2>
          <p>{error}</p>
          <button
            type="button"
            className="rec-retry-btn"
            onClick={() => void loadRecommendations()}
          >
            Try again
          </button>
        </div>
      </main>
    )
  }

  return (
    <main className="recommendations-page">
      <header className="recommendations-header">
        <div>
          <h1>Job Recommendations</h1>
          <p>
            Transparent role matches ranked from your skills, academics, and
            preferences.
          </p>
        </div>

        <Link to="/profile" className="recommendations-profile-link">
          <SlidersHorizontal size={15} />
          Tune Profile &amp; Preferences
        </Link>
      </header>

      {recommendations.length > 0 && (
        <>
          <section className="recommendations-bento" aria-label="Match summary">
            <div className="rec-kpi-card">
              <span className="rec-kpi-icon rec-kpi-icon--blue">
                <Sparkles size={19} />
              </span>
              <div className="rec-kpi-meta">
                <span className="rec-kpi-label">Recommended Roles</span>
                <strong className="rec-kpi-value">
                  {recommendations.length}
                </strong>
              </div>
            </div>

            <div className="rec-kpi-card">
              <span className="rec-kpi-icon rec-kpi-icon--teal">
                <ShieldCheck size={19} />
              </span>
              <div className="rec-kpi-meta">
                <span className="rec-kpi-label">Eligible Right Now</span>
                <strong className="rec-kpi-value">{eligibleCount}</strong>
              </div>
            </div>

            <div className="rec-kpi-card">
              <span className="rec-kpi-icon rec-kpi-icon--sky">
                <TrendingUp size={19} />
              </span>
              <div className="rec-kpi-meta">
                <span className="rec-kpi-label">Best Match Score</span>
                <strong className="rec-kpi-value">
                  {topMatchScore.toFixed(0)}%
                </strong>
              </div>
            </div>
          </section>

          <section
            className="recommendations-controls"
            aria-label="Filter and sort recommendations"
          >
            <div className="rec-filter-pills" role="group" aria-label="Filter">
              <button
                type="button"
                className={`rec-pill-btn ${filter === 'all' ? 'is-active' : ''}`}
                onClick={() => setFilter('all')}
              >
                All ({recommendations.length})
              </button>
              <button
                type="button"
                className={`rec-pill-btn ${filter === 'eligible' ? 'is-active' : ''}`}
                onClick={() => setFilter('eligible')}
              >
                Eligible Only ({eligibleCount})
              </button>
            </div>

            <label className="rec-sort-wrap">
              <span>Sort by</span>
              <select
                className="rec-sort-select"
                value={sortBy}
                onChange={(event) =>
                  setSortBy(event.target.value as SortOption)
                }
              >
                <option value="score-desc">Highest Match %</option>
                <option value="eligible-first">Eligible First</option>
                <option value="company">Company (A–Z)</option>
              </select>
            </label>
          </section>
        </>
      )}

      {recommendations.length === 0 ? (
        <div className="recommendations-state">
          <Sparkles size={28} />
          <h2>No recommendations yet</h2>
          <p>
            Add your skills, education, and target role preferences in your
            profile so Placelyt can match you with open roles.
          </p>
          <Link to="/profile" className="rec-cta-btn">
            Complete Profile
            <ArrowRight size={15} />
          </Link>
        </div>
      ) : visibleRecommendations.length === 0 ? (
        <div className="recommendations-state">
          <ShieldCheck size={28} />
          <h2>No eligible roles under this filter</h2>
          <p>
            Switch back to All to inspect near-miss roles and see which skills
            or criteria will unlock them.
          </p>
          <button
            type="button"
            className="rec-retry-btn"
            onClick={() => setFilter('all')}
          >
            Show all recommendations
          </button>
        </div>
      ) : (
        <section
          className="recommendations-list"
          aria-label="Recommended jobs"
        >
          {visibleRecommendations.map((recommendation) => {
            const existingApp = applicationByJobId.get(recommendation.jobId)
            const hasSkillGaps = recommendation.missingSkills.length > 0
            const isLowScoreDespiteSkills =
              recommendation.eligible &&
              !hasSkillGaps &&
              recommendation.matchScore < 75

            return (
              <article
                className="recommendation-card"
                key={recommendation.jobId}
              >
                <div className="recommendation-card-header">
                  <div>
                    <h2>{recommendation.jobTitle}</h2>
                    <p className="recommendation-company">
                      <Building2 size={14} />
                      {recommendation.companyName}
                    </p>
                  </div>

                  <div className="recommendation-score">
                    <span>Match score</span>
                    <strong>{recommendation.matchScore.toFixed(1)}%</strong>
                  </div>
                </div>

                <div className="recommendation-score-bar">
                  <div
                    className="recommendation-score-fill"
                    role="progressbar"
                    aria-label="Match score"
                    aria-valuenow={recommendation.matchScore}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    style={{
                      width: `${Math.min(100, Math.max(0, recommendation.matchScore))}%`,
                    }}
                  />
                </div>

                <div className="recommendation-badges">
                  <span
                    className={
                      recommendation.eligible
                        ? 'eligibility-badge eligible'
                        : 'eligibility-badge not-eligible'
                    }
                  >
                    {recommendation.eligible ? (
                      <>
                        <CheckCircle2 size={13} />
                        Eligible
                      </>
                    ) : (
                      <>
                        <XCircle size={13} />
                        Not eligible
                      </>
                    )}
                  </span>

                  {recommendation.matchingStrategy === 'HYBRID' && (
                    <span
                      className="rec-hybrid-badge"
                      title="Hybrid ranking: 75% deterministic rule fit + 25% semantic vector alignment"
                    >
                      <Sparkles size={12} />
                      Hybrid AI
                    </span>
                  )}

                  {existingApp && (
                    <span className="rec-applied-badge">
                      <CheckCircle2 size={13} />
                      {formatStatus(existingApp.status)}
                    </span>
                  )}
                </div>

                {recommendation.matchingStrategy === 'HYBRID' &&
                  typeof recommendation.ruleScore === 'number' &&
                  typeof recommendation.semanticScore === 'number' && (
                    <div
                      className="rec-hybrid-breakdown"
                      aria-label="Hybrid match score breakdown"
                    >
                      <div className="rec-breakdown-pill">
                        <span className="rec-breakdown-label">Rule Fit</span>
                        <strong>{recommendation.ruleScore.toFixed(0)}%</strong>
                      </div>
                      <span className="rec-breakdown-sep" aria-hidden="true">
                        +
                      </span>
                      <div className="rec-breakdown-pill rec-breakdown-pill--semantic">
                        <span className="rec-breakdown-label">
                          Semantic Fit
                        </span>
                        <strong>
                          {recommendation.semanticScore.toFixed(0)}%
                        </strong>
                      </div>
                    </div>
                  )}

                {recommendation.matchHighlights &&
                  recommendation.matchHighlights.length > 0 && (
                    <ul
                      className="rec-highlights-list"
                      aria-label="Why this role matches"
                    >
                      {recommendation.matchHighlights.map((highlight) => (
                        <li key={highlight}>
                          <Sparkles size={12} />
                          <span>{highlight}</span>
                        </li>
                      ))}
                    </ul>
                  )}

                {isLowScoreDespiteSkills && (
                  <div className="rec-insight-note">
                    <Info size={15} />
                    <span>
                      Your core skills match, and the remaining score weighs
                      role preferences, location, and experience.{' '}
                      <Link to="/profile">Update profile</Link> to refine this
                      match.
                    </span>
                  </div>
                )}

                <div className="recommendation-skills">
                  <div className="recommendation-skill-group">
                    <h3>Matched Skills</h3>
                    {recommendation.matchedSkills.length > 0 ? (
                      <ul className="skill-list matched-skills">
                        {recommendation.matchedSkills.map((skill) => (
                          <li key={skill}>{skill}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="no-skills">No matched skills yet</p>
                    )}
                  </div>

                  <div className="recommendation-skill-group">
                    <h3>Missing Skills</h3>
                    {(() => {
                      const relatedSet = new Set(
                        (recommendation.relatedMatchedSkills ?? []).map((r) =>
                          r.requiredSkill.toLowerCase(),
                        ),
                      )
                      const trueMissing = recommendation.missingSkills.filter(
                        (skill) => !relatedSet.has(skill.toLowerCase()),
                      )
                      return trueMissing.length > 0 ? (
                        <ul className="skill-list missing-skills">
                          {trueMissing.map((skill) => (
                            <li key={skill}>{skill}</li>
                          ))}
                        </ul>
                      ) : (
                        <p className="no-skills">No true skill gaps</p>
                      )
                    })()}
                  </div>
                </div>

                {recommendation.relatedMatchedSkills &&
                  recommendation.relatedMatchedSkills.length > 0 && (
                    <div className="recommendation-related-skills">
                      <h3>Related &amp; Transferable Coverage</h3>
                      <ul className="skill-list related-skills">
                        {recommendation.relatedMatchedSkills.map((match) => (
                          <li
                            key={`${match.requiredSkill}-${match.matchedViaSkill}`}
                            title={`${match.relationType === 'RELATED' ? 'Related' : 'Transferable'} via your ${match.matchedViaSkill} skill (${Math.round(match.confidence * 100)}% semantic overlap)`}
                          >
                            <strong>{match.requiredSkill}</strong>
                            <span className="related-skill-via">
                              {match.relationType === 'RELATED'
                                ? `via ${match.matchedViaSkill}`
                                : `transferable from ${match.matchedViaSkill}`}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                <div className="recommendation-card-footer">
                  {hasSkillGaps && (
                    <Link to="/career" className="rec-secondary-link">
                      <Compass size={14} />
                      Close gaps in Roadmap
                    </Link>
                  )}

                  <Link
                    to={`/jobs/${recommendation.jobId}`}
                    className="rec-cta-btn"
                  >
                    {existingApp ? 'View Application' : 'View & Apply'}
                    <ArrowRight size={15} />
                  </Link>
                </div>
              </article>
            )
          })}
        </section>
      )}
    </main>
  )
}

export default RecommendationsPage
