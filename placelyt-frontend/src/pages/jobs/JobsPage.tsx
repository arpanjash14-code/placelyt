import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  ArrowRight,
  Bookmark,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  Loader2,
  MapPin,
  RotateCcw,
  Search,
  Sparkles,
  X,
} from 'lucide-react'
import { useAuth } from '../../context/useAuth'
import { getApplicationsByUser } from '../../services/application/applicationService'
import {
  getAllJobs,
  naturalSearchJobs,
  type NaturalLanguageJobSearchResponse,
} from '../../services/job/jobService'
import {
  getSavedJobs,
  saveJob,
  unsaveJob,
} from '../../services/saved-job/savedJobService'
import type { Application } from '../../types/application'
import type { Job } from '../../types/job'
import type { SavedJobResponse } from '../../types/savedJob'
import './JobsPage.css'

type SortOption = 'title' | 'salary-asc' | 'salary-desc' | 'deadline'
type ViewTab = 'all' | 'saved'

const JOBS_PER_PAGE = 10

const formatLabel = (value: string) =>
  value
    .replaceAll('_', ' ')
    .toLowerCase()
    .replace(/\b\w/g, (char) => char.toUpperCase())

const formatMoney = (amount: number): string => {
  if (amount >= 100000) {
    const lpa = amount / 100000
    return `₹${Number.isInteger(lpa) ? lpa : lpa.toFixed(1)}L`
  }
  return `₹${amount.toLocaleString('en-IN')}`
}

const formatSalaryRange = (min: number | null, max: number | null): string | null => {
  if (min !== null && max !== null) {
    return `${formatMoney(min)} – ${formatMoney(max)}`
  }
  if (min !== null) return `From ${formatMoney(min)}`
  if (max !== null) return `Up to ${formatMoney(max)}`
  return null
}

const formatDeadline = (value: string | null): string | null => {
  if (!value) return null
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return value
  return parsed.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

function JobsPage() {
  const { user } = useAuth()

  const [jobs, setJobs] = useState<Job[]>([])
  const [applications, setApplications] = useState<Application[]>([])
  const [savedJobIds, setSavedJobIds] = useState<Set<number>>(new Set())
  const [activeTab, setActiveTab] = useState<ViewTab>('all')
  const [togglingJobId, setTogglingJobId] = useState<number | null>(null)
  const [saveError, setSaveError] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [employmentType, setEmploymentType] = useState('')
  const [workMode, setWorkMode] = useState('')
  const [sortBy, setSortBy] = useState<SortOption>('title')
  const [currentPage, setCurrentPage] = useState(1)
  const [nlQuery, setNlQuery] = useState('')
  const [nlLoading, setNlLoading] = useState(false)
  const [nlError, setNlError] = useState('')
  const [nlResult, setNlResult] = useState<NaturalLanguageJobSearchResponse | null>(null)

  const loadJobs = async () => {
    try {
      setIsLoading(true)
      setError('')
      setSaveError('')

      const [jobsData, appsData, savedData] = await Promise.all([
        getAllJobs(),
        user?.id
          ? getApplicationsByUser(user.id).catch(() => [] as Application[])
          : Promise.resolve([] as Application[]),
        user?.id
          ? getSavedJobs().catch(() => [] as SavedJobResponse[])
          : Promise.resolve([] as SavedJobResponse[]),
      ])

      setJobs(jobsData)
      setApplications(appsData)
      setSavedJobIds(new Set(savedData.map((item) => item.jobId)))
    } catch {
      setError('Unable to load jobs. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    void loadJobs()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id])

  const applicationByJobId = useMemo(() => {
    const map = new Map<number, Application>()
    for (const app of applications) {
      map.set(app.jobId, app)
    }
    return map
  }, [applications])

  const employmentTypes = useMemo(
    () => [...new Set(jobs.map((job) => job.employmentType))].sort(),
    [jobs],
  )

  const workModes = useMemo(
    () => [...new Set(jobs.map((job) => job.workMode))].sort(),
    [jobs],
  )

  const hasActiveFilters =
    searchTerm.trim() !== '' ||
    employmentType !== '' ||
    workMode !== '' ||
    sortBy !== 'title'

  const savedCount = useMemo(
    () => jobs.filter((job) => savedJobIds.has(job.id)).length,
    [jobs, savedJobIds],
  )

  const baseJobs = nlResult ? nlResult.results : jobs

  const filteredJobs = baseJobs.filter((job) => {
    if (activeTab === 'saved' && !savedJobIds.has(job.id)) {
      return false
    }

    const query = searchTerm.trim().toLowerCase()

    const matchesSearch =
      query === '' ||
      job.title.toLowerCase().includes(query) ||
      job.companyName.toLowerCase().includes(query) ||
      job.location.toLowerCase().includes(query) ||
      job.requiredSkills?.some((skill) => skill.toLowerCase().includes(query))

    const matchesEmploymentType =
      employmentType === '' || job.employmentType === employmentType

    const matchesWorkMode = workMode === '' || job.workMode === workMode

    return matchesSearch && matchesEmploymentType && matchesWorkMode
  })

  const sortedJobs = nlResult && sortBy === 'title'
    ? filteredJobs
    : [...filteredJobs].sort((a, b) => {
        switch (sortBy) {
          case 'title':
            return a.title.localeCompare(b.title)

          case 'salary-asc':
            if (a.minimumSalary === null) return 1
            if (b.minimumSalary === null) return -1
            return a.minimumSalary - b.minimumSalary

          case 'salary-desc':
            if (a.minimumSalary === null) return 1
            if (b.minimumSalary === null) return -1
            return b.minimumSalary - a.minimumSalary

          case 'deadline':
            if (!a.applicationDeadline) return 1
            if (!b.applicationDeadline) return -1
            return (
              new Date(a.applicationDeadline).getTime() -
              new Date(b.applicationDeadline).getTime()
            )

          default:
            return 0
        }
      })

  const totalPages = Math.ceil(sortedJobs.length / JOBS_PER_PAGE)
  const safePage = Math.min(currentPage, Math.max(1, totalPages))
  const startIndex = (safePage - 1) * JOBS_PER_PAGE
  const paginatedJobs = sortedJobs.slice(startIndex, startIndex + JOBS_PER_PAGE)

  const runNaturalSearch = async (queryText: string) => {
    const trimmed = queryText.trim()
    if (!trimmed) {
      setNlResult(null)
      setNlError('')
      return
    }
    setNlQuery(trimmed)
    setNlLoading(true)
    setNlError('')
    try {
      const res = await naturalSearchJobs(trimmed, 25)
      setNlResult(res)
      setActiveTab('all')
      setCurrentPage(1)
    } catch {
      setNlError('Natural-language search could not complete. Try again or use the standard filters below.')
    } finally {
      setNlLoading(false)
    }
  }

  const clearNaturalSearch = () => {
    setNlQuery('')
    setNlResult(null)
    setNlError('')
    setCurrentPage(1)
  }

  const handleTabChange = (tab: ViewTab) => {
    setActiveTab(tab)
    setCurrentPage(1)
  }

  const handleToggleSave = async (jobId: number) => {
    if (togglingJobId !== null) return

    const wasSaved = savedJobIds.has(jobId)
    setTogglingJobId(jobId)
    setSaveError('')

    try {
      if (wasSaved) {
        await unsaveJob(jobId)
        setSavedJobIds((prev) => {
          const next = new Set(prev)
          next.delete(jobId)
          return next
        })
      } else {
        await saveJob(jobId)
        setSavedJobIds((prev) => {
          const next = new Set(prev)
          next.add(jobId)
          return next
        })
      }
    } catch {
      setSaveError('Unable to update saved job. Please try again.')
    } finally {
      setTogglingJobId(null)
    }
  }

  const handleSearchChange = (value: string) => {
    setSearchTerm(value)
    setCurrentPage(1)
  }

  const handleEmploymentTypeChange = (value: string) => {
    setEmploymentType(value)
    setCurrentPage(1)
  }

  const handleWorkModeChange = (value: string) => {
    setWorkMode(value)
    setCurrentPage(1)
  }

  const handleSortChange = (value: SortOption) => {
    setSortBy(value)
    setCurrentPage(1)
  }

  const clearFilters = () => {
    setSearchTerm('')
    setEmploymentType('')
    setWorkMode('')
    setSortBy('title')
    setCurrentPage(1)
  }

  if (isLoading) {
    return (
      <main className="jobs-page">
        <div className="jobs-header">
          <div>
            <h1 className="jobs-header__title">Explore Jobs</h1>
            <p className="jobs-header__subtitle">
              Discover open roles and check your deterministic eligibility.
            </p>
          </div>
        </div>
        <div className="jobs-skeleton-list" aria-busy="true" aria-label="Loading jobs">
          <div className="jobs-skeleton-card" />
          <div className="jobs-skeleton-card" />
          <div className="jobs-skeleton-card" />
        </div>
      </main>
    )
  }

  if (error) {
    return (
      <main className="jobs-page">
        <div className="jobs-state-card" role="alert">
          <AlertCircle size={28} />
          <h2>Couldn't load jobs</h2>
          <p>{error}</p>
          <button
            type="button"
            className="jobs-retry-btn"
            onClick={() => void loadJobs()}
          >
            Try again
          </button>
        </div>
      </main>
    )
  }

  return (
    <main className="jobs-page">
      <header className="jobs-header">
        <div>
          <h1 className="jobs-header__title">Explore Jobs</h1>
          <p className="jobs-header__subtitle">
            Discover opportunities that match your skills and placement timeline.
          </p>
        </div>
        <span className="jobs-header__meta">
          <Briefcase size={15} />
          {jobs.length} open {jobs.length === 1 ? 'role' : 'roles'}
        </span>
      </header>

      <div className="jobs-tabs" role="tablist" aria-label="Job views">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'all'}
          className={`jobs-tab ${activeTab === 'all' ? 'is-active' : ''}`}
          onClick={() => handleTabChange('all')}
        >
          All Jobs
          <span className="jobs-tab__count">{jobs.length}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'saved'}
          className={`jobs-tab ${activeTab === 'saved' ? 'is-active' : ''}`}
          onClick={() => handleTabChange('saved')}
        >
          <Bookmark size={14} />
          Saved Jobs
          <span className="jobs-tab__count">{savedCount}</span>
        </button>
      </div>

      {saveError && (
        <div className="jobs-save-error" role="alert">
          <AlertCircle size={15} />
          <span>{saveError}</span>
        </div>
      )}

      <section className="jobs-nl-card" aria-label="Natural language job search">
        <form
          className="jobs-nl-form"
          onSubmit={(e) => {
            e.preventDefault()
            void runNaturalSearch(nlQuery)
          }}
        >
          <div className="jobs-nl-input-wrap">
            <Sparkles size={16} className="jobs-nl-icon" aria-hidden="true" />
            <input
              type="text"
              className="jobs-nl-input"
              value={nlQuery}
              onChange={(e) => setNlQuery(e.target.value)}
              placeholder='Ask in plain English — e.g. "remote Java backend internships in Bangalore"'
              aria-label="Natural language career search"
            />
            {nlQuery && (
              <button
                type="button"
                className="jobs-nl-clear"
                onClick={clearNaturalSearch}
                aria-label="Clear smart search"
              >
                <X size={14} />
              </button>
            )}
          </div>
          <button
            type="submit"
            className="jobs-nl-btn"
            disabled={nlLoading || !nlQuery.trim()}
          >
            {nlLoading ? (
              <>
                <Loader2 size={15} className="jobs-spin" />
                Searching...
              </>
            ) : (
              <>
                <Sparkles size={15} />
                Smart Search
              </>
            )}
          </button>
        </form>

        <div className="jobs-nl-examples">
          <span>Try:</span>
          {[
            'Remote Java backend internships',
            'Hybrid React roles in Bangalore',
            'Full-time backend above 10 LPA',
          ].map((sample) => (
            <button
              key={sample}
              type="button"
              className="jobs-nl-pill"
              onClick={() => void runNaturalSearch(sample)}
            >
              {sample}
            </button>
          ))}
        </div>

        {nlError && (
          <div className="jobs-save-error" role="alert">
            <AlertCircle size={15} />
            <span>{nlError}</span>
          </div>
        )}

        {nlResult && (
          <div className={`jobs-nl-summary ${nlResult.relaxedMatch ? 'is-relaxed' : ''}`}>
            <div className="jobs-nl-summary-head">
              <span>{nlResult.explanation}</span>
              <button
                type="button"
                className="jobs-nl-reset"
                onClick={clearNaturalSearch}
              >
                Reset to all jobs
              </button>
            </div>
            <div className="jobs-nl-chips">
              {nlResult.parsedFilters.workMode && (
                <span className="jobs-nl-chip">
                  Work Mode: {formatLabel(nlResult.parsedFilters.workMode)}
                </span>
              )}
              {nlResult.parsedFilters.employmentType && (
                <span className="jobs-nl-chip">
                  Type: {formatLabel(nlResult.parsedFilters.employmentType)}
                </span>
              )}
              {nlResult.parsedFilters.location && (
                <span className="jobs-nl-chip">
                  Location: {nlResult.parsedFilters.location}
                </span>
              )}
              {nlResult.parsedFilters.minSalary !== null && (
                <span className="jobs-nl-chip">
                  Min Salary: {formatMoney(nlResult.parsedFilters.minSalary)}
                </span>
              )}
              {nlResult.parsedFilters.graduationYear !== null && (
                <span className="jobs-nl-chip">
                  Batch: {nlResult.parsedFilters.graduationYear}
                </span>
              )}
              {nlResult.parsedFilters.skills.map((skill) => (
                <span key={skill} className="jobs-nl-chip is-skill">
                  Skill: {skill}
                </span>
              ))}
            </div>
          </div>
        )}
      </section>

      <section className="jobs-toolbar" aria-label="Filter and sort jobs">
        <div className="jobs-field jobs-field--search">
          <label htmlFor="job-search">Search</label>
          <div className="jobs-search-wrap">
            <Search size={16} className="jobs-search-icon" aria-hidden="true" />
            <input
              id="job-search"
              className="jobs-input jobs-input--search"
              type="search"
              placeholder="Title, company, location, or skill..."
              value={searchTerm}
              onChange={(event) => handleSearchChange(event.target.value)}
            />
          </div>
        </div>

        <div className="jobs-field">
          <label htmlFor="employment-type">Type</label>
          <select
            id="employment-type"
            className="jobs-select"
            value={employmentType}
            onChange={(event) => handleEmploymentTypeChange(event.target.value)}
          >
            <option value="">All types</option>
            {employmentTypes.map((type) => (
              <option key={type} value={type}>
                {formatLabel(type)}
              </option>
            ))}
          </select>
        </div>

        <div className="jobs-field">
          <label htmlFor="work-mode">Work Mode</label>
          <select
            id="work-mode"
            className="jobs-select"
            value={workMode}
            onChange={(event) => handleWorkModeChange(event.target.value)}
          >
            <option value="">All modes</option>
            {workModes.map((mode) => (
              <option key={mode} value={mode}>
                {formatLabel(mode)}
              </option>
            ))}
          </select>
        </div>

        <div className="jobs-field">
          <label htmlFor="sort-by">Sort By</label>
          <select
            id="sort-by"
            className="jobs-select"
            value={sortBy}
            onChange={(event) =>
              handleSortChange(event.target.value as SortOption)
            }
          >
            <option value="title">Title (A–Z)</option>
            <option value="salary-desc">Salary (High to Low)</option>
            <option value="salary-asc">Salary (Low to High)</option>
            <option value="deadline">Deadline (Earliest)</option>
          </select>
        </div>

        <button
          type="button"
          className="jobs-clear-btn"
          onClick={clearFilters}
          disabled={!hasActiveFilters}
        >
          <RotateCcw size={14} />
          Reset
        </button>
      </section>

      <div className="jobs-results-bar">
        <span>
          Showing <strong>{paginatedJobs.length}</strong> of{' '}
          <strong>{sortedJobs.length}</strong> matching roles
        </span>
        {applications.length > 0 && (
          <span>
            {applications.length}{' '}
            {applications.length === 1 ? 'application' : 'applications'} tracked
          </span>
        )}
      </div>

      {jobs.length === 0 ? (
        <div className="jobs-state-card">
          <Briefcase size={28} />
          <h2>No open roles right now</h2>
          <p>Check back soon as new campus and off-campus listings are posted.</p>
        </div>
      ) : activeTab === 'saved' && savedCount === 0 ? (
        <div className="jobs-state-card">
          <Bookmark size={28} />
          <h2>No saved jobs yet</h2>
          <p>
            Bookmark roles you want to revisit later and they will appear here.
          </p>
          <button
            type="button"
            className="jobs-retry-btn"
            onClick={() => handleTabChange('all')}
          >
            Browse all jobs
          </button>
        </div>
      ) : sortedJobs.length === 0 ? (
        <div className="jobs-state-card">
          <Search size={28} />
          <h2>No matching jobs</h2>
          <p>Try broadening your search keywords or resetting the active filters.</p>
          <button type="button" className="jobs-retry-btn" onClick={clearFilters}>
            Reset filters
          </button>
        </div>
      ) : (
        <>
          <section className="jobs-list" aria-label="Available jobs">
            {paginatedJobs.map((job) => {
              const application = applicationByJobId.get(job.id)
              const isSaved = savedJobIds.has(job.id)
              const isToggling = togglingJobId === job.id
              const salaryText = formatSalaryRange(
                job.minimumSalary,
                job.maximumSalary,
              )
              const deadlineText = formatDeadline(job.applicationDeadline)
              const visibleSkills = job.requiredSkills?.slice(0, 4) ?? []
              const remainingSkills = Math.max(
                0,
                (job.requiredSkills?.length ?? 0) - visibleSkills.length,
              )

              return (
                <article className="job-card" key={job.id}>
                  <div className="job-card__main">
                    <div className="job-card__top">
                      <h2 className="job-card__title">{job.title}</h2>
                      {job.applicationMode === 'EXTERNAL_PORTAL' && (
                        <span className="job-badge job-badge--external">
                          <ExternalLink size={11} />
                          External Portal
                        </span>
                      )}
                      {application && (
                        <span
                          className={`job-badge job-badge--${application.status.toLowerCase()}`}
                        >
                          <CheckCircle2 size={12} />
                          {formatLabel(application.status)}
                        </span>
                      )}
                    </div>

                    <span className="job-card__company">
                      <Building2 size={15} />
                      {job.companyName}
                    </span>

                    <div className="job-card__meta">
                      <span className="job-card__meta-item">
                        <MapPin size={14} />
                        {job.location}
                      </span>
                      <span className="job-card__meta-item">
                        <Briefcase size={14} />
                        {formatLabel(job.employmentType)}
                      </span>
                      <span className="job-card__meta-item">
                        <Clock size={14} />
                        {formatLabel(job.workMode)}
                      </span>
                      {deadlineText && (
                        <span className="job-card__meta-item">
                          <Calendar size={14} />
                          Due {deadlineText}
                        </span>
                      )}
                    </div>

                    {visibleSkills.length > 0 && (
                      <div className="job-card__skills">
                        {visibleSkills.map((skill) => (
                          <span className="job-skill-chip" key={skill}>
                            {skill}
                          </span>
                        ))}
                        {remainingSkills > 0 && (
                          <span className="job-skill-chip job-skill-chip--more">
                            +{remainingSkills} more
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="job-card__actions">
                    {salaryText && (
                      <span className="job-card__salary">{salaryText}</span>
                    )}
                    <div className="job-card__btn-row">
                      <button
                        type="button"
                        className={`job-save-btn ${isSaved ? 'job-save-btn--saved' : ''}`}
                        onClick={() => void handleToggleSave(job.id)}
                        disabled={isToggling}
                        aria-pressed={isSaved}
                        aria-label={
                          isSaved
                            ? `Remove ${job.title} from saved jobs`
                            : `Save ${job.title}`
                        }
                        title={isSaved ? 'Remove from saved' : 'Save job'}
                      >
                        <Bookmark
                          size={16}
                          fill={isSaved ? 'currentColor' : 'none'}
                        />
                      </button>
                      <Link to={`/jobs/${job.id}`} className="job-card__cta">
                        View Details
                        <ArrowRight size={15} />
                      </Link>
                    </div>
                  </div>
                </article>
              )
            })}
          </section>

          {totalPages > 1 && (
            <nav className="jobs-pagination" aria-label="Job list pagination">
              <button
                type="button"
                className="jobs-page-btn"
                onClick={() => setCurrentPage(Math.max(1, safePage - 1))}
                disabled={safePage === 1}
              >
                Previous
              </button>

              {Array.from({ length: totalPages }, (_, index) => index + 1).map(
                (page) => (
                  <button
                    key={page}
                    type="button"
                    className={`jobs-page-btn ${safePage === page ? 'is-active' : ''}`}
                    onClick={() => setCurrentPage(page)}
                    aria-current={safePage === page ? 'page' : undefined}
                  >
                    {page}
                  </button>
                ),
              )}

              <button
                type="button"
                className="jobs-page-btn"
                onClick={() => setCurrentPage(Math.min(totalPages, safePage + 1))}
                disabled={safePage === totalPages}
              >
                Next
              </button>
            </nav>
          )}
        </>
      )}
    </main>
  )
}

export default JobsPage