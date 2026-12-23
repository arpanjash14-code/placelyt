import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  ArrowRight,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  MapPin,
  RotateCcw,
  Search,
} from 'lucide-react'
import { useAuth } from '../../context/useAuth'
import { getApplicationsByUser } from '../../services/application/applicationService'
import { getAllJobs } from '../../services/job/jobService'
import type { Application } from '../../types/application'
import type { Job } from '../../types/job'
import './JobsPage.css'

type SortOption = 'title' | 'salary-asc' | 'salary-desc' | 'deadline'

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
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [employmentType, setEmploymentType] = useState('')
  const [workMode, setWorkMode] = useState('')
  const [sortBy, setSortBy] = useState<SortOption>('title')
  const [currentPage, setCurrentPage] = useState(1)

  const loadJobs = async () => {
    try {
      setIsLoading(true)
      setError('')

      const [jobsData, appsData] = await Promise.all([
        getAllJobs(),
        user?.id
          ? getApplicationsByUser(user.id).catch(() => [] as Application[])
          : Promise.resolve([] as Application[]),
      ])

      setJobs(jobsData)
      setApplications(appsData)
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

  const filteredJobs = jobs.filter((job) => {
    const query = searchTerm.trim().toLowerCase()

    const matchesSearch =
      job.title.toLowerCase().includes(query) ||
      job.companyName.toLowerCase().includes(query) ||
      job.location.toLowerCase().includes(query) ||
      job.requiredSkills?.some((skill) => skill.toLowerCase().includes(query))

    const matchesEmploymentType =
      employmentType === '' || job.employmentType === employmentType

    const matchesWorkMode = workMode === '' || job.workMode === workMode

    return matchesSearch && matchesEmploymentType && matchesWorkMode
  })

  const sortedJobs = [...filteredJobs].sort((a, b) => {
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
  const startIndex = (currentPage - 1) * JOBS_PER_PAGE
  const paginatedJobs = sortedJobs.slice(startIndex, startIndex + JOBS_PER_PAGE)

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
                    <Link to={`/jobs/${job.id}`} className="job-card__cta">
                      View Details
                      <ArrowRight size={15} />
                    </Link>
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
                onClick={() => setCurrentPage((page) => page - 1)}
                disabled={currentPage === 1}
              >
                Previous
              </button>

              {Array.from({ length: totalPages }, (_, index) => index + 1).map(
                (page) => (
                  <button
                    key={page}
                    type="button"
                    className={`jobs-page-btn ${currentPage === page ? 'is-active' : ''}`}
                    onClick={() => setCurrentPage(page)}
                    aria-current={currentPage === page ? 'page' : undefined}
                  >
                    {page}
                  </button>
                ),
              )}

              <button
                type="button"
                className="jobs-page-btn"
                onClick={() => setCurrentPage((page) => page + 1)}
                disabled={currentPage === totalPages}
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