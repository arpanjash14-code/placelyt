import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  ArrowUpRight,
  Briefcase,
  Building2,
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  FileText,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react'

import { useAuth } from '../../context/useAuth'
import {
  getApplicationsByUser,
  withdrawApplication,
} from '../../services/application/applicationService'
import type { Application, ApplicationStatus } from '../../types/application'

import './ApplicationsPage.css'

type FilterKey = 'ALL' | 'ACTIVE' | ApplicationStatus
type SortOption = 'NEWEST' | 'OLDEST' | 'COMPANY' | 'STAGE'

const PIPELINE_STAGES: { key: ApplicationStatus; label: string }[] = [
  { key: 'APPLIED', label: 'Applied' },
  { key: 'UNDER_REVIEW', label: 'In Review' },
  { key: 'SHORTLISTED', label: 'Shortlisted' },
  { key: 'INTERVIEW', label: 'Interview' },
  { key: 'OFFERED', label: 'Offered' },
]

const STATUS_META: Record<
  ApplicationStatus,
  { label: string; tone: 'info' | 'warning' | 'success' | 'danger' | 'muted'; rank: number }
> = {
  APPLIED: { label: 'Applied', tone: 'info', rank: 1 },
  UNDER_REVIEW: { label: 'In Review', tone: 'info', rank: 2 },
  SHORTLISTED: { label: 'Shortlisted', tone: 'warning', rank: 3 },
  INTERVIEW: { label: 'Interview', tone: 'warning', rank: 4 },
  OFFERED: { label: 'Offered', tone: 'success', rank: 5 },
  REJECTED: { label: 'Rejected', tone: 'danger', rank: 0 },
  WITHDRAWN: { label: 'Withdrawn', tone: 'muted', rank: -1 },
}

const WITHDRAWABLE_STATUSES = new Set<ApplicationStatus>([
  'APPLIED',
  'UNDER_REVIEW',
  'SHORTLISTED',
  'INTERVIEW',
])

const FILTER_OPTIONS: { key: FilterKey; label: string }[] = [
  { key: 'ALL', label: 'All' },
  { key: 'ACTIVE', label: 'Active' },
  { key: 'APPLIED', label: 'Applied' },
  { key: 'UNDER_REVIEW', label: 'In Review' },
  { key: 'SHORTLISTED', label: 'Shortlisted' },
  { key: 'INTERVIEW', label: 'Interview' },
  { key: 'OFFERED', label: 'Offered' },
  { key: 'REJECTED', label: 'Rejected' },
  { key: 'WITHDRAWN', label: 'Withdrawn' },
]

const formatAppliedDate = (isoDate: string): string => {
  const date = new Date(isoDate)
  if (Number.isNaN(date.getTime())) return 'Recently'
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date)
}

const getStageIndex = (status: ApplicationStatus): number =>
  PIPELINE_STAGES.findIndex((stage) => stage.key === status)

function ApplicationsPage() {
  const { user } = useAuth()

  const [applications, setApplications] = useState<Application[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)

  const [searchQuery, setSearchQuery] = useState('')
  const [activeFilter, setActiveFilter] = useState<FilterKey>('ALL')
  const [sortBy, setSortBy] = useState<SortOption>('NEWEST')
  const [expandedIds, setExpandedIds] = useState<Record<number, boolean>>({})

  const [withdrawTarget, setWithdrawTarget] = useState<Application | null>(null)
  const [withdrawing, setWithdrawing] = useState(false)
  const [actionError, setActionError] = useState('')

  useEffect(() => {
    if (!user) return

    let isMounted = true

    const fetchApplications = async () => {
      try {
        setLoading(true)
        setError('')
        const data = await getApplicationsByUser(user.id)
        if (isMounted) setApplications(data)
      } catch {
        if (isMounted) {
          setError('Unable to load your applications right now. Please try again.')
        }
      } finally {
        if (isMounted) setLoading(false)
      }
    }

    void fetchApplications()

    return () => {
      isMounted = false
    }
  }, [user, refreshKey])

  const counts = useMemo(() => {
    const map: Record<FilterKey, number> = {
      ALL: applications.length,
      ACTIVE: 0,
      APPLIED: 0,
      UNDER_REVIEW: 0,
      SHORTLISTED: 0,
      INTERVIEW: 0,
      OFFERED: 0,
      REJECTED: 0,
      WITHDRAWN: 0,
    }

    for (const app of applications) {
      map[app.status] += 1
      if (WITHDRAWABLE_STATUSES.has(app.status)) {
        map.ACTIVE += 1
      }
    }

    return map
  }, [applications])

  const filteredApplications = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()

    const filtered = applications.filter((app) => {
      if (activeFilter === 'ACTIVE') {
        if (!WITHDRAWABLE_STATUSES.has(app.status)) return false
      } else if (activeFilter !== 'ALL' && app.status !== activeFilter) {
        return false
      }

      if (!query) return true
      return (
        app.jobTitle.toLowerCase().includes(query) ||
        app.companyName.toLowerCase().includes(query)
      )
    })

    return [...filtered].sort((a, b) => {
      if (sortBy === 'NEWEST') {
        return new Date(b.appliedAt).getTime() - new Date(a.appliedAt).getTime()
      }
      if (sortBy === 'OLDEST') {
        return new Date(a.appliedAt).getTime() - new Date(b.appliedAt).getTime()
      }
      if (sortBy === 'COMPANY') {
        return a.companyName.localeCompare(b.companyName)
      }
      return STATUS_META[b.status].rank - STATUS_META[a.status].rank
    })
  }, [applications, activeFilter, searchQuery, sortBy])

  const toggleDetails = (id: number) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  const handleConfirmWithdraw = async () => {
    if (!withdrawTarget) return

    try {
      setWithdrawing(true)
      setActionError('')
      await withdrawApplication(withdrawTarget.id)
      setApplications((prev) =>
        prev.map((app) =>
          app.id === withdrawTarget.id ? { ...app, status: 'WITHDRAWN' } : app,
        ),
      )
      setWithdrawTarget(null)
    } catch {
      setActionError('Could not withdraw this application. Please try again.')
    } finally {
      setWithdrawing(false)
    }
  }

  const clearFilters = () => {
    setSearchQuery('')
    setActiveFilter('ALL')
    setSortBy('NEWEST')
  }

  return (
    <div className="applications-page">
      <section className="applications-hero">
        <div>
          <span className="applications-eyebrow">Application Tracker</span>
          <h1 className="applications-title">My Applications</h1>
          <p className="applications-subtitle">
            Track every submitted role, monitor pipeline progress, and manage active
            applications in one place.
          </p>
        </div>

        <div className="applications-hero-actions">
          <button
            type="button"
            className="apps-btn apps-btn-secondary"
            onClick={() => setRefreshKey((k) => k + 1)}
            disabled={loading}
          >
            <RefreshCw size={16} className={loading ? 'is-spinning' : ''} />
            <span>Refresh</span>
          </button>

          <Link to="/jobs" className="apps-btn apps-btn-primary">
            <Briefcase size={16} />
            <span>Browse Jobs</span>
          </Link>
        </div>
      </section>

      <section className="applications-kpis" aria-label="Application summary">
        <div className="apps-kpi-card">
          <span className="apps-kpi-label">Total Submitted</span>
          <strong className="apps-kpi-value">{counts.ALL}</strong>
          <span className="apps-kpi-hint">Across all placement drives</span>
        </div>

        <div className="apps-kpi-card">
          <span className="apps-kpi-label">Active Pipeline</span>
          <strong className="apps-kpi-value is-blue">{counts.ACTIVE}</strong>
          <span className="apps-kpi-hint">Applied through interview</span>
        </div>

        <div className="apps-kpi-card">
          <span className="apps-kpi-label">Shortlisted & Interview</span>
          <strong className="apps-kpi-value is-amber">
            {counts.SHORTLISTED + counts.INTERVIEW}
          </strong>
          <span className="apps-kpi-hint">
            {counts.INTERVIEW} in interview stage
          </span>
        </div>

        <div className="apps-kpi-card">
          <span className="apps-kpi-label">Offers Received</span>
          <strong className="apps-kpi-value is-teal">{counts.OFFERED}</strong>
          <span className="apps-kpi-hint">Final selections</span>
        </div>
      </section>

      <section className="applications-toolbar">
        <div className="apps-toolbar-top">
          <div className="apps-search-box">
            <Search size={16} className="apps-search-icon" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by role or company..."
              aria-label="Search applications"
            />
            {searchQuery && (
              <button
                type="button"
                className="apps-search-clear"
                aria-label="Clear search"
                onClick={() => setSearchQuery('')}
              >
                <X size={14} />
              </button>
            )}
          </div>

          <div className="apps-sort-box">
            <label htmlFor="apps-sort-select">Sort by</label>
            <select
              id="apps-sort-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
            >
              <option value="NEWEST">Newest first</option>
              <option value="OLDEST">Oldest first</option>
              <option value="STAGE">Highest stage</option>
              <option value="COMPANY">Company (A–Z)</option>
            </select>
          </div>
        </div>

        <div className="apps-filter-pills" role="tablist" aria-label="Filter by status">
          {FILTER_OPTIONS.map((opt) => {
            const count = counts[opt.key]
            const isActive = activeFilter === opt.key
            return (
              <button
                key={opt.key}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={`apps-filter-pill ${isActive ? 'is-active' : ''}`}
                onClick={() => setActiveFilter(opt.key)}
              >
                <span>{opt.label}</span>
                <span className="apps-filter-count">{count}</span>
              </button>
            )
          })}
        </div>
      </section>

      {error && (
        <div className="apps-banner is-error" role="alert">
          <AlertCircle size={18} />
          <span>{error}</span>
          <button
            type="button"
            className="apps-inline-link"
            onClick={() => setRefreshKey((k) => k + 1)}
          >
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="applications-list" aria-busy="true">
          {[1, 2, 3].map((item) => (
            <div key={item} className="app-card is-skeleton">
              <div className="skeleton-line w-40" />
              <div className="skeleton-line w-25" />
              <div className="skeleton-bar" />
            </div>
          ))}
        </div>
      ) : applications.length === 0 ? (
        <div className="apps-empty-state">
          <div className="apps-empty-icon">
            <Sparkles size={26} />
          </div>
          <h2>No applications yet</h2>
          <p>
            Once you apply to open roles, you can track every status update and
            interview milestone right here.
          </p>
          <div className="apps-empty-actions">
            <Link to="/recommendations" className="apps-btn apps-btn-primary">
              <Sparkles size={16} />
              <span>View Matched Jobs</span>
            </Link>
            <Link to="/jobs" className="apps-btn apps-btn-secondary">
              <Briefcase size={16} />
              <span>Explore All Jobs</span>
            </Link>
          </div>
        </div>
      ) : filteredApplications.length === 0 ? (
        <div className="apps-empty-state">
          <div className="apps-empty-icon">
            <Search size={24} />
          </div>
          <h2>No matching applications</h2>
          <p>Try adjusting your search query or switching to a different status tab.</p>
          <button
            type="button"
            className="apps-btn apps-btn-secondary"
            onClick={clearFilters}
          >
            Clear filters
          </button>
        </div>
      ) : (
        <div className="applications-list">
          {filteredApplications.map((app) => {
            const meta = STATUS_META[app.status]
            const stageIndex = getStageIndex(app.status)
            const isTerminalNegative =
              app.status === 'REJECTED' || app.status === 'WITHDRAWN'
            const canWithdraw = WITHDRAWABLE_STATUSES.has(app.status)
            const hasDetails = Boolean(app.coverLetter || app.resumeUrl || app.notes)
            const isExpanded = Boolean(expandedIds[app.id])

            return (
              <article key={app.id} className="app-card">
                <div className="app-card-header">
                  <div className="app-card-title-block">
                    <div className="app-card-company">
                      <Building2 size={15} />
                      <span>{app.companyName}</span>
                    </div>
                    <h2 className="app-card-role">
                      <Link to={`/jobs/${app.jobId}`}>{app.jobTitle}</Link>
                    </h2>
                    <div className="app-card-meta">
                      <span>
                        <Calendar size={14} />
                        Applied {formatAppliedDate(app.appliedAt)}
                      </span>
                      <span className="app-meta-dot" aria-hidden="true">
                        •
                      </span>
                      <span>Application #{app.id}</span>
                    </div>
                  </div>

                  <span className={`app-status-badge is-${meta.tone}`}>
                    {meta.label}
                  </span>
                </div>

                {isTerminalNegative ? (
                  <div className={`app-terminal-note is-${meta.tone}`}>
                    {app.status === 'REJECTED'
                      ? 'This application was not selected to move forward. Keep refining your skills and applying to strong matches.'
                      : 'You withdrew this application. It is no longer active in the recruiter pipeline.'}
                  </div>
                ) : (
                  <div
                    className="app-timeline"
                    aria-label={`Application stage: ${meta.label}`}
                  >
                    {PIPELINE_STAGES.map((stage, idx) => {
                      const isDone = idx < stageIndex
                      const isCurrent = idx === stageIndex
                      return (
                        <div
                          key={stage.key}
                          className={`timeline-step ${isDone ? 'is-done' : ''} ${
                            isCurrent ? 'is-current' : ''
                          }`}
                        >
                          <div className="timeline-track">
                            <span className="timeline-dot">
                              {isDone ? <Check size={12} strokeWidth={3} /> : idx + 1}
                            </span>
                            {idx < PIPELINE_STAGES.length - 1 && (
                              <span className="timeline-connector" />
                            )}
                          </div>
                          <span className="timeline-label">{stage.label}</span>
                        </div>
                      )
                    })}
                  </div>
                )}

                {hasDetails && isExpanded && (
                  <div className="app-submission-details">
                    {app.resumeUrl && (
                      <div className="app-detail-row">
                        <span className="app-detail-label">Submitted Resume</span>
                        <a
                          href={app.resumeUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="app-detail-link"
                        >
                          <FileText size={14} />
                          <span>Open Resume Link</span>
                          <ExternalLink size={13} />
                        </a>
                      </div>
                    )}

                    {app.coverLetter && (
                      <div className="app-detail-row">
                        <span className="app-detail-label">Cover Letter</span>
                        <p className="app-detail-text">{app.coverLetter}</p>
                      </div>
                    )}

                    {app.notes && (
                      <div className="app-detail-row">
                        <span className="app-detail-label">Notes</span>
                        <p className="app-detail-text">{app.notes}</p>
                      </div>
                    )}
                  </div>
                )}

                <div className="app-card-footer">
                  <div className="app-card-footer-left">
                    {hasDetails && (
                      <button
                        type="button"
                        className="apps-ghost-btn"
                        onClick={() => toggleDetails(app.id)}
                      >
                        {isExpanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                        <span>{isExpanded ? 'Hide Details' : 'Submission Details'}</span>
                      </button>
                    )}
                  </div>

                  <div className="app-card-footer-right">
                    <Link to={`/jobs/${app.jobId}`} className="apps-ghost-btn">
                      <span>View Job</span>
                      <ArrowUpRight size={15} />
                    </Link>

                    {canWithdraw && (
                      <button
                        type="button"
                        className="apps-ghost-btn is-danger"
                        onClick={() => {
                          setActionError('')
                          setWithdrawTarget(app)
                        }}
                      >
                        <Trash2 size={15} />
                        <span>Withdraw</span>
                      </button>
                    )}
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}

      {withdrawTarget && (
        <div
          className="apps-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="withdraw-modal-title"
          onClick={() => !withdrawing && setWithdrawTarget(null)}
        >
          <div className="apps-modal" onClick={(e) => e.stopPropagation()}>
            <div className="apps-modal-header">
              <h3 id="withdraw-modal-title">Withdraw Application?</h3>
              <button
                type="button"
                className="apps-modal-close"
                aria-label="Close modal"
                disabled={withdrawing}
                onClick={() => setWithdrawTarget(null)}
              >
                <X size={18} />
              </button>
            </div>

            <p className="apps-modal-body">
              Are you sure you want to withdraw your application for{' '}
              <strong>{withdrawTarget.jobTitle}</strong> at{' '}
              <strong>{withdrawTarget.companyName}</strong>? This action cannot be
              undone.
            </p>

            {actionError && (
              <div className="apps-banner is-error" role="alert">
                <AlertCircle size={16} />
                <span>{actionError}</span>
              </div>
            )}

            <div className="apps-modal-actions">
              <button
                type="button"
                className="apps-btn apps-btn-secondary"
                disabled={withdrawing}
                onClick={() => setWithdrawTarget(null)}
              >
                Keep Application
              </button>
              <button
                type="button"
                className="apps-btn apps-btn-danger"
                disabled={withdrawing}
                onClick={() => void handleConfirmWithdraw()}
              >
                {withdrawing ? 'Withdrawing...' : 'Yes, Withdraw'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default ApplicationsPage