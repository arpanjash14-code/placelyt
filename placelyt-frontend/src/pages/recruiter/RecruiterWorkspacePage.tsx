import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import axios from 'axios'
import {
  AlertCircle,
  Award,
  BadgeCheck,
  Briefcase,
  CheckCircle2,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  FileText,
  Lock,
  Plus,
  Search,
  Trash2,
  Unlock,
  UserCheck,
  Users,
  X,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { useAuth } from '../../context/useAuth'
import {
  getApplicationsForCompany,
  updateApplicationStatus,
} from '../../services/application/applicationService'
import {
  createJob,
  deleteJob,
  getJobsByCompany,
  updateJob,
} from '../../services/job/jobService'
import { getAllSkills } from '../../services/skill/skillService'
import { fetchApplicationResumeBlob } from '../../services/verification/verificationService'
import type { Application, ApplicationStatus } from '../../types/application'
import type { ApplicationMode, Job } from '../../types/job'
import type { Skill } from '../../types/skill'
import '../workspace/WorkspaceConsole.css'

type RecruiterTab = 'jobs' | 'applicants'

const PIPELINE_STATUSES: ApplicationStatus[] = [
  'APPLIED',
  'UNDER_REVIEW',
  'SHORTLISTED',
  'INTERVIEW',
  'OFFERED',
  'REJECTED',
]

const FUNNEL_STAGES: { status: ApplicationStatus; label: string; color: string }[] = [
  { status: 'APPLIED', label: 'Applied', color: '#60A5FA' },
  { status: 'UNDER_REVIEW', label: 'Review', color: '#3B82F6' },
  { status: 'SHORTLISTED', label: 'Shortlisted', color: '#2563EB' },
  { status: 'INTERVIEW', label: 'Interview', color: '#0EA5E9' },
  { status: 'OFFERED', label: 'Offered', color: '#14B8A6' },
]

function getDefaultDeadline(): string {
  const date = new Date()
  date.setDate(date.getDate() + 30)
  return date.toISOString().slice(0, 10)
}

function getAllowedNextStatuses(current: ApplicationStatus): ApplicationStatus[] {
  switch (current) {
    case 'APPLIED':
      return ['APPLIED', 'UNDER_REVIEW', 'REJECTED']
    case 'UNDER_REVIEW':
      return ['UNDER_REVIEW', 'SHORTLISTED', 'REJECTED']
    case 'SHORTLISTED':
      return ['SHORTLISTED', 'INTERVIEW', 'REJECTED']
    case 'INTERVIEW':
      return ['INTERVIEW', 'OFFERED', 'REJECTED']
    default:
      return [current]
  }
}

function RecruiterWorkspacePage() {
  const { user } = useAuth()
  const formRef = useRef<HTMLElement | null>(null)

  const [activeTab, setActiveTab] = useState<RecruiterTab>('jobs')
  const [jobs, setJobs] = useState<Job[]>([])
  const [applications, setApplications] = useState<Application[]>([])
  const [allSkills, setAllSkills] = useState<Skill[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  // Post / Edit job form state
  const [editingJobId, setEditingJobId] = useState<number | null>(null)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [employmentType, setEmploymentType] = useState('FULL_TIME')
  const [workMode, setWorkMode] = useState('HYBRID')
  const [location, setLocation] = useState('Bengaluru, India')
  const [minimumSalary, setMinimumSalary] = useState('')
  const [maximumSalary, setMaximumSalary] = useState('')
  const [minimumCgpa, setMinimumCgpa] = useState('7.0')
  const [eligibleGraduationYear, setEligibleGraduationYear] = useState('2027')
  const [applicationDeadline, setApplicationDeadline] = useState(getDefaultDeadline)
  const [jobStatus, setJobStatus] = useState('OPEN')
  const [applicationMode, setApplicationMode] =
    useState<ApplicationMode>('IN_PLATFORM')
  const [externalApplyUrl, setExternalApplyUrl] = useState('')
  const [requireResume, setRequireResume] = useState(true)
  const [requireCoverLetter, setRequireCoverLetter] = useState(false)
  const [requirePortfolioUrl, setRequirePortfolioUrl] = useState(false)
  const [selectedSkillIds, setSelectedSkillIds] = useState<number[]>([])
  const [skillSearch, setSkillSearch] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [togglingJobId, setTogglingJobId] = useState<number | null>(null)

  // Applicant filters & slide-over review drawer
  const [filterJobId, setFilterJobId] = useState<string>('ALL')
  const [filterStage, setFilterStage] = useState<string>('ALL')
  const [applicantQuery, setApplicantQuery] = useState('')
  const [selectedApplicantId, setSelectedApplicantId] = useState<number | null>(null)
  const [resumeBlobUrl, setResumeBlobUrl] = useState<string | null>(null)
  const [resumeLoading, setResumeLoading] = useState(false)
  const [resumeError, setResumeError] = useState('')

  const loadWorkspace = async () => {
    if (!user?.companyId) {
      setLoading(false)
      return
    }
    try {
      setLoading(true)
      setError('')
      const [companyJobs, companyApps, skillsCatalog] = await Promise.all([
        getJobsByCompany(user.companyId),
        getApplicationsForCompany().catch(() => [] as Application[]),
        getAllSkills().catch(() => [] as Skill[]),
      ])
      setJobs(companyJobs)
      setApplications(companyApps)
      setAllSkills(skillsCatalog)
    } catch {
      setError('Unable to load your recruiter workspace right now.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadWorkspace()
  }, [user?.companyId])

  const selectedApplicant = useMemo(
    () => applications.find((a) => a.id === selectedApplicantId) ?? null,
    [applications, selectedApplicantId],
  )

  // Load authenticated PDF resume blob when drawer opens on an in-platform uploaded resume
  useEffect(() => {
    let active = true
    let objectUrl: string | null = null

    const loadResume = async () => {
      setResumeError('')
      setResumeBlobUrl(null)

      const url = selectedApplicant?.resumeUrl?.trim()
      if (!url || !url.startsWith('/api/documents/')) {
        setResumeLoading(false)
        return
      }

      try {
        setResumeLoading(true)
        const blob = await fetchApplicationResumeBlob(url)
        if (!active) return
        objectUrl = URL.createObjectURL(blob)
        setResumeBlobUrl(objectUrl)
      } catch {
        if (active) {
          setResumeError('Could not load the uploaded resume PDF preview.')
        }
      } finally {
        if (active) {
          setResumeLoading(false)
        }
      }
    }

    void loadResume()

    return () => {
      active = false
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl)
      }
    }
  }, [selectedApplicant?.id, selectedApplicant?.resumeUrl])

  // KPIs & pipeline funnel data (10.5.1)
  const kpis = useMemo(() => {
    const openRoles = jobs.filter((j) => j.status === 'OPEN').length
    const totalApplicants = applications.length
    const shortlistedOrInterview = applications.filter(
      (a) => a.status === 'SHORTLISTED' || a.status === 'INTERVIEW',
    ).length
    const offers = applications.filter((a) => a.status === 'OFFERED').length
    const rejected = applications.filter((a) => a.status === 'REJECTED').length
    return {
      openRoles,
      totalRoles: jobs.length,
      totalApplicants,
      shortlistedOrInterview,
      offers,
      rejected,
    }
  }, [jobs, applications])

  const funnelData = useMemo(
    () =>
      FUNNEL_STAGES.map((stage) => ({
        stage: stage.label,
        count: applications.filter((a) => a.status === stage.status).length,
        color: stage.color,
      })),
    [applications],
  )

  const filteredSkills = useMemo(() => {
    const q = skillSearch.trim().toLowerCase()
    const matches = q
      ? allSkills.filter((s) => s.name.toLowerCase().includes(q))
      : allSkills
    return matches.slice(0, 24)
  }, [allSkills, skillSearch])

  const filteredApplications = useMemo(() => {
    const q = applicantQuery.trim().toLowerCase()
    return applications.filter((app) => {
      if (filterJobId !== 'ALL' && String(app.jobId) !== filterJobId) {
        return false
      }
      if (filterStage !== 'ALL' && app.status !== filterStage) {
        return false
      }
      if (q) {
        const haystack = [
          app.studentName ?? '',
          app.studentEmail ?? '',
          app.jobTitle ?? '',
          app.studentCollege ?? '',
          app.studentBranch ?? '',
          ...(app.studentSkills ?? []),
        ]
          .join(' ')
          .toLowerCase()
        if (!haystack.includes(q)) {
          return false
        }
      }
      return true
    })
  }, [applications, filterJobId, filterStage, applicantQuery])

  const resetJobForm = () => {
    setEditingJobId(null)
    setTitle('')
    setDescription('')
    setEmploymentType('FULL_TIME')
    setWorkMode('HYBRID')
    setLocation('Bengaluru, India')
    setMinimumSalary('')
    setMaximumSalary('')
    setMinimumCgpa('7.0')
    setEligibleGraduationYear('2027')
    setApplicationDeadline(getDefaultDeadline())
    setJobStatus('OPEN')
    setApplicationMode('IN_PLATFORM')
    setExternalApplyUrl('')
    setRequireResume(true)
    setRequireCoverLetter(false)
    setRequirePortfolioUrl(false)
    setSelectedSkillIds([])
    setSkillSearch('')
  }

  const startEditingJob = (job: Job) => {
    setError('')
    setSuccess('')
    setEditingJobId(job.id)
    setTitle(job.title)
    setDescription(job.description)
    setEmploymentType(job.employmentType)
    setWorkMode(job.workMode)
    setLocation(job.location)
    setMinimumSalary(job.minimumSalary != null ? String(job.minimumSalary) : '')
    setMaximumSalary(job.maximumSalary != null ? String(job.maximumSalary) : '')
    setMinimumCgpa(job.minimumCgpa != null ? String(job.minimumCgpa) : '')
    setEligibleGraduationYear(
      job.eligibleGraduationYear != null ? String(job.eligibleGraduationYear) : '',
    )
    setApplicationDeadline(job.applicationDeadline ?? getDefaultDeadline())
    setJobStatus(job.status || 'OPEN')
    setApplicationMode(job.applicationMode ?? 'IN_PLATFORM')
    setExternalApplyUrl(job.externalApplyUrl ?? '')
    setRequireResume(Boolean(job.requireResume))
    setRequireCoverLetter(Boolean(job.requireCoverLetter))
    setRequirePortfolioUrl(Boolean(job.requirePortfolioUrl))

    const nameSet = new Set(
      (job.requiredSkills ?? []).map((name) => name.trim().toLowerCase()),
    )
    const matchedIds = allSkills
      .filter((s) => nameSet.has(s.name.trim().toLowerCase()))
      .map((s) => s.id)
    setSelectedSkillIds(matchedIds)
    setActiveTab('jobs')
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const toggleSkillSelection = (skillId: number) => {
    setSelectedSkillIds((prev) =>
      prev.includes(skillId)
        ? prev.filter((id) => id !== skillId)
        : [...prev, skillId],
    )
  }

  const handleSubmitJob = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!user?.companyId) return
    setError('')
    setSuccess('')
    setSubmitting(true)

    const payload = {
      title: title.trim(),
      description: description.trim(),
      employmentType,
      workMode,
      location: location.trim(),
      minimumSalary: minimumSalary ? Number(minimumSalary) : undefined,
      maximumSalary: maximumSalary ? Number(maximumSalary) : undefined,
      minimumCgpa: minimumCgpa ? Number(minimumCgpa) : undefined,
      eligibleGraduationYear: eligibleGraduationYear
        ? Number(eligibleGraduationYear)
        : undefined,
      requiredSkillIds: selectedSkillIds,
      applicationDeadline: applicationDeadline || undefined,
      status: editingJobId ? jobStatus : 'OPEN',
      applicationMode,
      externalApplyUrl:
        applicationMode === 'EXTERNAL_PORTAL'
          ? externalApplyUrl.trim()
          : undefined,
      requireResume,
      requireCoverLetter,
      requirePortfolioUrl,
    }

    try {
      if (editingJobId) {
        const updated = await updateJob(editingJobId, payload)
        setJobs((prev) => prev.map((j) => (j.id === updated.id ? updated : j)))
        resetJobForm()
        setSuccess(`Updated "${updated.title}" successfully.`)
      } else {
        const created = await createJob(user.companyId, payload)
        setJobs((prev) => [created, ...prev])
        resetJobForm()
        setSuccess(`Posted "${created.title}" successfully.`)
      }
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.data?.message) {
        setError(String(err.response.data.message))
      } else {
        setError(
          editingJobId
            ? 'Could not update job. Check all fields and try again.'
            : 'Could not publish job. Check all fields and try again.',
        )
      }
    } finally {
      setSubmitting(false)
    }
  }

  const handleToggleJobStatus = async (job: Job) => {
    setError('')
    setSuccess('')
    setTogglingJobId(job.id)

    const nextStatus = job.status === 'OPEN' ? 'CLOSED' : 'OPEN'
    const today = new Date().toISOString().slice(0, 10)
    const needsFreshDeadline =
      nextStatus === 'OPEN' &&
      (!job.applicationDeadline || job.applicationDeadline < today)

    const nameSet = new Set(
      (job.requiredSkills ?? []).map((name) => name.trim().toLowerCase()),
    )
    const matchedSkillIds = allSkills
      .filter((s) => nameSet.has(s.name.trim().toLowerCase()))
      .map((s) => s.id)

    try {
      const updated = await updateJob(job.id, {
        title: job.title,
        description: job.description,
        employmentType: job.employmentType,
        workMode: job.workMode,
        location: job.location,
        minimumSalary: job.minimumSalary ?? undefined,
        maximumSalary: job.maximumSalary ?? undefined,
        minimumCgpa: job.minimumCgpa ?? undefined,
        requiredDegree: job.requiredDegree ?? undefined,
        eligibleGraduationYear: job.eligibleGraduationYear ?? undefined,
        eligibleBranches: job.eligibleBranches ?? [],
        requiredSkillIds: matchedSkillIds,
        applicationDeadline: needsFreshDeadline
          ? getDefaultDeadline()
          : (job.applicationDeadline ?? undefined),
        status: nextStatus,
        applicationMode: job.applicationMode ?? 'IN_PLATFORM',
        externalApplyUrl: job.externalApplyUrl ?? undefined,
        requireResume: Boolean(job.requireResume),
        requireCoverLetter: Boolean(job.requireCoverLetter),
        requirePortfolioUrl: Boolean(job.requirePortfolioUrl),
      })
      setJobs((prev) => prev.map((j) => (j.id === updated.id ? updated : j)))
      setSuccess(
        nextStatus === 'OPEN'
          ? `Re-opened "${updated.title}".`
          : `Closed "${updated.title}" to new applicants.`,
      )
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.data?.message) {
        setError(String(err.response.data.message))
      } else {
        setError('Unable to update job status right now.')
      }
    } finally {
      setTogglingJobId(null)
    }
  }

  const handleDeleteJob = async (jobId: number) => {
    setError('')
    setSuccess('')
    try {
      await deleteJob(jobId)
      setJobs((prev) => prev.filter((j) => j.id !== jobId))
      if (editingJobId === jobId) {
        resetJobForm()
      }
      setSuccess('Job removed.')
    } catch {
      setError('Unable to delete this job.')
    }
  }

  const handleStatusChange = async (
    applicationId: number,
    newStatus: ApplicationStatus,
  ) => {
    setError('')
    setSuccess('')
    try {
      const updated = await updateApplicationStatus(applicationId, newStatus)
      setApplications((prev) =>
        prev.map((app) => (app.id === updated.id ? updated : app)),
      )
      setSuccess(`Updated applicant stage to ${newStatus.replaceAll('_', ' ')}.`)
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.data?.message) {
        setError(String(err.response.data.message))
      } else {
        setError('Could not update application status.')
      }
    }
  }

  const applicantDisplayName = (app: Application) =>
    app.studentName?.trim() || `Student #${app.userId}`

  return (
    <main className="console-page">
      <header className="console-header">
        <div>
          <p className="console-eyebrow">Recruiter Desk</p>
          <h1>{user?.companyName || 'Recruiter'} Workspace</h1>
          <p className="console-subtitle">
            Publish in-platform or external-portal roles, review verified
            applicants with resumes, and move candidates through your pipeline.
          </p>
        </div>
      </header>

      {/* 10.5.1 — Top Overview Strip: 4 KPI cards + Pipeline Funnel */}
      {!loading && (
        <>
          <section
            className="recruiter-overview-grid"
            aria-label="Recruiter overview metrics"
          >
            <article className="recruiter-kpi-card">
              <div className="recruiter-kpi-top">
                <span>Open Roles</span>
                <Briefcase size={16} color="#2563EB" />
              </div>
              <span className="recruiter-kpi-value">{kpis.openRoles}</span>
              <span className="recruiter-kpi-sub">
                {kpis.totalRoles} total posted
              </span>
            </article>

            <article className="recruiter-kpi-card">
              <div className="recruiter-kpi-top">
                <span>Total Applicants</span>
                <Users size={16} color="#3B82F6" />
              </div>
              <span className="recruiter-kpi-value">{kpis.totalApplicants}</span>
              <span className="recruiter-kpi-sub">
                Across all active listings
              </span>
            </article>

            <article className="recruiter-kpi-card">
              <div className="recruiter-kpi-top">
                <span>Shortlisted / Interview</span>
                <UserCheck size={16} color="#0EA5E9" />
              </div>
              <span className="recruiter-kpi-value">
                {kpis.shortlistedOrInterview}
              </span>
              <span className="recruiter-kpi-sub">In active evaluation</span>
            </article>

            <article className="recruiter-kpi-card">
              <div className="recruiter-kpi-top">
                <span>Offers</span>
                <Award size={16} color="#14B8A6" />
              </div>
              <span className="recruiter-kpi-value">{kpis.offers}</span>
              <span className="recruiter-kpi-sub">
                {kpis.rejected} declined/rejected
              </span>
            </article>
          </section>

          <section className="recruiter-funnel-card">
            <div className="recruiter-funnel-header">
              <h2>Hiring Pipeline Funnel</h2>
              <div className="recruiter-funnel-meta">
                <span>
                  {kpis.totalApplicants === 0
                    ? 'Applications will appear here as candidates apply'
                    : `${kpis.totalApplicants} candidate${kpis.totalApplicants === 1 ? '' : 's'} tracked`}
                </span>
              </div>
            </div>
            <div className="recruiter-funnel-chart">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={funnelData}
                  margin={{ top: 8, right: 16, left: -18, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="rgba(148, 163, 184, 0.25)"
                  />
                  <XAxis
                    dataKey="stage"
                    tick={{ fontSize: 12, fill: 'var(--text-secondary, #64748b)' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 12, fill: 'var(--text-secondary, #64748b)' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: 'rgba(37, 99, 235, 0.08)' }}
                    contentStyle={{
                      borderRadius: '10px',
                      border: '1px solid var(--border-color, #e2e8f0)',
                      background: 'var(--bg-surface, #ffffff)',
                      color: 'var(--text-primary, #0f172a)',
                      fontSize: '0.84rem',
                    }}
                  />
                  <Bar dataKey="count" radius={[8, 8, 0, 0]} maxBarSize={52}>
                    {funnelData.map((entry) => (
                      <Cell key={entry.stage} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>
        </>
      )}

      <div className="console-tabs" role="tablist">
        <button
          type="button"
          className={`console-tab ${activeTab === 'jobs' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('jobs')}
        >
          <Briefcase size={15} />
          Company Jobs
          <span className="console-tab-count">{jobs.length}</span>
        </button>
        <button
          type="button"
          className={`console-tab ${activeTab === 'applicants' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('applicants')}
        >
          <Users size={15} />
          Applicants
          <span className="console-tab-count">{applications.length}</span>
        </button>
      </div>

      {error && (
        <div className="console-alert is-error" role="alert">
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="console-alert is-success" role="status">
          <CheckCircle2 size={16} />
          <span>{success}</span>
        </div>
      )}

      {loading ? (
        <section className="console-card">
          <p className="console-empty">Loading recruiter workspace...</p>
        </section>
      ) : activeTab === 'jobs' ? (
        <>
          <section className="console-card" ref={formRef}>
            <div className="recruiter-funnel-header">
              <h2>{editingJobId ? 'Edit Role' : 'Post a New Role'}</h2>
              {editingJobId && (
                <button
                  type="button"
                  className="console-btn console-btn--ghost"
                  onClick={resetJobForm}
                >
                  <X size={14} />
                  Cancel Edit
                </button>
              )}
            </div>

            <form className="console-form-grid" onSubmit={handleSubmitJob}>
              <div className="console-field">
                <label htmlFor="rec-job-title">Role Title</label>
                <input
                  id="rec-job-title"
                  className="console-input"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Software Engineer Intern"
                  required
                />
              </div>

              <div className="console-field">
                <label htmlFor="rec-job-location">Location</label>
                <input
                  id="rec-job-location"
                  className="console-input"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  required
                />
              </div>

              <div className="console-field">
                <label htmlFor="rec-job-type">Employment Type</label>
                <select
                  id="rec-job-type"
                  className="console-select"
                  value={employmentType}
                  onChange={(e) => setEmploymentType(e.target.value)}
                >
                  <option value="FULL_TIME">Full Time</option>
                  <option value="INTERNSHIP">Internship</option>
                  <option value="PART_TIME">Part Time</option>
                  <option value="CONTRACT">Contract</option>
                </select>
              </div>

              <div className="console-field">
                <label htmlFor="rec-work-mode">Work Mode</label>
                <select
                  id="rec-work-mode"
                  className="console-select"
                  value={workMode}
                  onChange={(e) => setWorkMode(e.target.value)}
                >
                  <option value="HYBRID">Hybrid</option>
                  <option value="REMOTE">Remote</option>
                  <option value="ONSITE">Onsite</option>
                </select>
              </div>

              <div className="console-field">
                <label htmlFor="rec-app-mode">Application Mode</label>
                <select
                  id="rec-app-mode"
                  className="console-select"
                  value={applicationMode}
                  onChange={(e) =>
                    setApplicationMode(e.target.value as ApplicationMode)
                  }
                >
                  <option value="IN_PLATFORM">In-Platform (Placelyt Apply)</option>
                  <option value="EXTERNAL_PORTAL">External Company Portal</option>
                </select>
              </div>

              <div className="console-field">
                <label htmlFor="rec-deadline">Application Deadline</label>
                <input
                  id="rec-deadline"
                  className="console-input"
                  type="date"
                  value={applicationDeadline}
                  onChange={(e) => setApplicationDeadline(e.target.value)}
                  required={jobStatus === 'OPEN'}
                />
              </div>

              {editingJobId && (
                <div className="console-field">
                  <label htmlFor="rec-job-status">Listing Status</label>
                  <select
                    id="rec-job-status"
                    className="console-select"
                    value={jobStatus}
                    onChange={(e) => setJobStatus(e.target.value)}
                  >
                    <option value="OPEN">OPEN</option>
                    <option value="CLOSED">CLOSED</option>
                    <option value="DRAFT">DRAFT</option>
                  </select>
                </div>
              )}

              {applicationMode === 'EXTERNAL_PORTAL' && (
                <div className="console-field is-full">
                  <label htmlFor="rec-ext-url">External Portal URL</label>
                  <input
                    id="rec-ext-url"
                    className="console-input"
                    type="url"
                    placeholder="https://careers.company.com/jobs/123"
                    value={externalApplyUrl}
                    onChange={(e) => setExternalApplyUrl(e.target.value)}
                    required
                  />
                </div>
              )}

              <div className="console-field">
                <label htmlFor="rec-min-sal">Min Salary (INR / year)</label>
                <input
                  id="rec-min-sal"
                  className="console-input"
                  type="number"
                  value={minimumSalary}
                  onChange={(e) => setMinimumSalary(e.target.value)}
                  placeholder="600000"
                />
              </div>

              <div className="console-field">
                <label htmlFor="rec-max-sal">Max Salary (INR / year)</label>
                <input
                  id="rec-max-sal"
                  className="console-input"
                  type="number"
                  value={maximumSalary}
                  onChange={(e) => setMaximumSalary(e.target.value)}
                  placeholder="1000000"
                />
              </div>

              <div className="console-field">
                <label htmlFor="rec-cgpa">Min CGPA</label>
                <input
                  id="rec-cgpa"
                  className="console-input"
                  type="number"
                  step="0.1"
                  value={minimumCgpa}
                  onChange={(e) => setMinimumCgpa(e.target.value)}
                />
              </div>

              <div className="console-field">
                <label htmlFor="rec-grad-year">Eligible Graduation Year</label>
                <input
                  id="rec-grad-year"
                  className="console-input"
                  type="number"
                  value={eligibleGraduationYear}
                  onChange={(e) => setEligibleGraduationYear(e.target.value)}
                />
              </div>

              {/* 10.5.3 — Required Skills (JobSkill) selector */}
              <div className="console-field is-full">
                <label htmlFor="rec-skill-search">
                  Required Skills ({selectedSkillIds.length} selected — powers
                  student match scoring)
                </label>
                <div className="skill-picker-box">
                  <input
                    id="rec-skill-search"
                    className="console-input"
                    value={skillSearch}
                    onChange={(e) => setSkillSearch(e.target.value)}
                    placeholder="Filter skills (e.g., Java, Spring Boot, React, SQL)..."
                  />
                  {allSkills.length === 0 ? (
                    <span className="console-row-meta">
                      No skills available in catalog yet.
                    </span>
                  ) : (
                    <div className="skill-chip-list">
                      {filteredSkills.map((skill) => {
                        const isSelected = selectedSkillIds.includes(skill.id)
                        return (
                          <button
                            key={skill.id}
                            type="button"
                            className={`skill-chip ${isSelected ? 'is-selected' : ''}`}
                            onClick={() => toggleSkillSelection(skill.id)}
                          >
                            {skill.name}
                            {isSelected && <X size={12} />}
                          </button>
                        )
                      })}
                    </div>
                  )}
                </div>
              </div>

              <div className="console-field is-full">
                <label htmlFor="rec-desc">Job Description</label>
                <textarea
                  id="rec-desc"
                  className="console-textarea"
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Key responsibilities, tech stack, and role overview..."
                  required
                />
              </div>

              {applicationMode === 'IN_PLATFORM' && (
                <div className="console-field is-full">
                  <div className="console-checkbox-row">
                    <label>
                      <input
                        type="checkbox"
                        checked={requireResume}
                        onChange={(e) => setRequireResume(e.target.checked)}
                      />
                      Require Resume
                    </label>
                    <label>
                      <input
                        type="checkbox"
                        checked={requireCoverLetter}
                        onChange={(e) => setRequireCoverLetter(e.target.checked)}
                      />
                      Require Cover Letter
                    </label>
                    <label>
                      <input
                        type="checkbox"
                        checked={requirePortfolioUrl}
                        onChange={(e) => setRequirePortfolioUrl(e.target.checked)}
                      />
                      Require Portfolio / GitHub URL
                    </label>
                  </div>
                </div>
              )}

              <div className="console-field is-full">
                <div className="drawer-actions-row">
                  <button
                    type="submit"
                    className="console-btn console-btn--primary"
                    disabled={submitting}
                  >
                    {editingJobId ? <CheckCircle2 size={15} /> : <Plus size={15} />}
                    {submitting
                      ? editingJobId
                        ? 'Saving...'
                        : 'Publishing...'
                      : editingJobId
                        ? 'Save Changes'
                        : 'Publish Job'}
                  </button>
                  {editingJobId && (
                    <button
                      type="button"
                      className="console-btn console-btn--ghost"
                      onClick={resetJobForm}
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            </form>
          </section>

          <section className="console-card">
            <h2>Active & Closed Listings</h2>
            {jobs.length === 0 ? (
              <p className="console-empty">No jobs posted for your company yet.</p>
            ) : (
              <div className="console-list">
                {jobs.map((job) => {
                  const applicantCount = applications.filter(
                    (a) => a.jobId === job.id,
                  ).length
                  return (
                    <div key={job.id} className="console-row">
                      <div className="console-row-main">
                        <div className="applicant-title-row">
                          <span className="console-row-title">{job.title}</span>
                          <span
                            className={`console-pill ${job.status === 'OPEN' ? 'is-teal' : 'is-closed'}`}
                          >
                            {job.status}
                          </span>
                          <span className="console-pill">
                            {applicantCount} applicant{applicantCount === 1 ? '' : 's'}
                          </span>
                        </div>
                        <span className="console-row-meta">
                          {job.location} · {job.workMode} ·{' '}
                          {job.applicationMode === 'EXTERNAL_PORTAL'
                            ? 'External Portal'
                            : 'In-Platform'}
                          {job.applicationDeadline
                            ? ` · Deadline ${job.applicationDeadline}`
                            : ''}
                        </span>
                        {job.requiredSkills && job.requiredSkills.length > 0 && (
                          <div className="skill-chip-list" style={{ marginTop: '0.35rem' }}>
                            {job.requiredSkills.slice(0, 6).map((skill) => (
                              <span key={skill} className="skill-chip-readonly">
                                {skill}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                      <div className="console-row-actions">
                        <button
                          type="button"
                          className="console-btn console-btn--ghost"
                          onClick={() => startEditingJob(job)}
                        >
                          <Edit3 size={14} />
                          Edit
                        </button>
                        <button
                          type="button"
                          className="console-btn console-btn--ghost"
                          disabled={togglingJobId === job.id}
                          onClick={() => void handleToggleJobStatus(job)}
                        >
                          {job.status === 'OPEN' ? (
                            <>
                              <Lock size={14} />
                              Close
                            </>
                          ) : (
                            <>
                              <Unlock size={14} />
                              Re-open
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          className="console-btn console-btn--danger"
                          onClick={() => void handleDeleteJob(job.id)}
                        >
                          <Trash2 size={14} />
                          Delete
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </section>
        </>
      ) : (
        /* 10.5.2 — Real Applicant Review List + Filters */
        <section className="console-card">
          <div className="recruiter-funnel-header">
            <h2>Applicant Pipeline</h2>
            <span className="console-row-meta">
              Showing {filteredApplications.length} of {applications.length}
            </span>
          </div>

          {applications.length > 0 && (
            <div className="recruiter-filter-bar">
              <div style={{ position: 'relative' }}>
                <Search
                  size={15}
                  style={{
                    position: 'absolute',
                    left: '0.7rem',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: 'var(--text-secondary, #64748b)',
                  }}
                />
                <input
                  className="console-input"
                  style={{ paddingLeft: '2.1rem' }}
                  value={applicantQuery}
                  onChange={(e) => setApplicantQuery(e.target.value)}
                  placeholder="Search by candidate name, email, or skill..."
                />
              </div>

              <select
                className="console-select"
                aria-label="Filter by role"
                value={filterJobId}
                onChange={(e) => setFilterJobId(e.target.value)}
              >
                <option value="ALL">All Roles</option>
                {jobs.map((job) => (
                  <option key={job.id} value={String(job.id)}>
                    {job.title}
                  </option>
                ))}
              </select>

              <select
                className="console-select"
                aria-label="Filter by stage"
                value={filterStage}
                onChange={(e) => setFilterStage(e.target.value)}
              >
                <option value="ALL">All Stages</option>
                {PIPELINE_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st.replaceAll('_', ' ')}
                  </option>
                ))}
              </select>
            </div>
          )}

          {applications.length === 0 ? (
            <p className="console-empty">
              No student applications received yet.
            </p>
          ) : filteredApplications.length === 0 ? (
            <p className="console-empty">
              No applicants match your current filter criteria.
            </p>
          ) : (
            <div className="console-list">
              {filteredApplications.map((app) => {
                const allowedStatuses = getAllowedNextStatuses(app.status)
                return (
                  <div key={app.id} className="console-row">
                    <div className="console-row-main">
                      <div className="applicant-title-row">
                        <span className="console-row-title">
                          {applicantDisplayName(app)}
                        </span>
                        {app.studentVerified && (
                          <span className="verified-inline-badge">
                            <BadgeCheck size={13} />
                            Verified
                          </span>
                        )}
                        {app.matchPercentage != null && (
                          <span
                            className={`match-score-pill ${app.matchPercentage >= 75 ? 'is-high' : ''}`}
                          >
                            {app.matchPercentage}% match
                          </span>
                        )}
                      </div>

                      <span className="console-row-meta">
                        {app.jobTitle}
                        {app.studentCgpa != null ? ` · CGPA ${app.studentCgpa.toFixed(1)}` : ''}
                        {app.studentGraduationYear
                          ? ` · Class of ${app.studentGraduationYear}`
                          : ''}
                        {app.studentBranch ? ` · ${app.studentBranch}` : ''}
                        {' · Applied '}
                        {new Date(app.appliedAt).toLocaleDateString('en-IN')}
                      </span>

                      {app.studentSkills && app.studentSkills.length > 0 && (
                        <div className="skill-chip-list" style={{ marginTop: '0.3rem' }}>
                          {app.studentSkills.slice(0, 5).map((skill) => (
                            <span key={skill} className="skill-chip-readonly">
                              {skill}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="console-row-actions">
                      <button
                        type="button"
                        className="console-btn console-btn--ghost"
                        onClick={() => setSelectedApplicantId(app.id)}
                      >
                        <Eye size={14} />
                        Review
                      </button>
                      <select
                        className="console-select"
                        style={{ width: 'auto' }}
                        value={app.status}
                        onChange={(e) =>
                          void handleStatusChange(
                            app.id,
                            e.target.value as ApplicationStatus,
                          )
                        }
                      >
                        {allowedStatuses.map((st) => (
                          <option key={st} value={st}>
                            {st.replaceAll('_', ' ')}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </section>
      )}

      {/* 10.5.2 — Slide-Over Applicant Review Drawer */}
      {selectedApplicant && (
        <div
          className="drawer-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Applicant review drawer"
          onClick={() => setSelectedApplicantId(null)}
        >
          <aside
            className="applicant-drawer"
            onClick={(e) => e.stopPropagation()}
          >
            <header className="applicant-drawer-header">
              <div>
                <div className="applicant-title-row">
                  <h2>{applicantDisplayName(selectedApplicant)}</h2>
                  {selectedApplicant.studentVerified && (
                    <span className="verified-inline-badge">
                      <BadgeCheck size={13} />
                      Verified Student
                    </span>
                  )}
                  {selectedApplicant.matchPercentage != null && (
                    <span
                      className={`match-score-pill ${selectedApplicant.matchPercentage >= 75 ? 'is-high' : ''}`}
                    >
                      {selectedApplicant.matchPercentage}% match
                    </span>
                  )}
                </div>
                <p className="console-row-meta" style={{ marginTop: '0.25rem' }}>
                  {selectedApplicant.jobTitle}
                  {selectedApplicant.studentEmail
                    ? ` · ${selectedApplicant.studentEmail}`
                    : ''}
                </p>
              </div>
              <button
                type="button"
                className="console-btn console-btn--ghost"
                aria-label="Close drawer"
                onClick={() => setSelectedApplicantId(null)}
              >
                <X size={16} />
              </button>
            </header>

            <div className="applicant-drawer-body">
              <div className="drawer-section">
                <h3>Pipeline Stage</h3>
                <select
                  className="console-select"
                  value={selectedApplicant.status}
                  onChange={(e) =>
                    void handleStatusChange(
                      selectedApplicant.id,
                      e.target.value as ApplicationStatus,
                    )
                  }
                >
                  {getAllowedNextStatuses(selectedApplicant.status).map((st) => (
                    <option key={st} value={st}>
                      {st.replaceAll('_', ' ')}
                    </option>
                  ))}
                </select>
              </div>

              <div className="drawer-section">
                <h3>Academic Snapshot</h3>
                <div className="drawer-meta-grid">
                  <div className="drawer-meta-item">
                    <span className="drawer-meta-label">College</span>
                    <span className="drawer-meta-value">
                      {selectedApplicant.studentCollege || 'Not specified'}
                    </span>
                  </div>
                  <div className="drawer-meta-item">
                    <span className="drawer-meta-label">Degree & Branch</span>
                    <span className="drawer-meta-value">
                      {[selectedApplicant.studentDegree, selectedApplicant.studentBranch]
                        .filter(Boolean)
                        .join(' · ') || 'Not specified'}
                    </span>
                  </div>
                  <div className="drawer-meta-item">
                    <span className="drawer-meta-label">CGPA</span>
                    <span className="drawer-meta-value">
                      {selectedApplicant.studentCgpa != null
                        ? selectedApplicant.studentCgpa.toFixed(2)
                        : '—'}
                    </span>
                  </div>
                  <div className="drawer-meta-item">
                    <span className="drawer-meta-label">Graduation Year</span>
                    <span className="drawer-meta-value">
                      {selectedApplicant.studentGraduationYear ?? '—'}
                    </span>
                  </div>
                </div>
              </div>

              {selectedApplicant.studentSkills &&
                selectedApplicant.studentSkills.length > 0 && (
                  <div className="drawer-section">
                    <h3>Top Skills</h3>
                    <div className="skill-chip-list">
                      {selectedApplicant.studentSkills.map((skill) => (
                        <span key={skill} className="skill-chip-readonly">
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

              <div className="drawer-section">
                <h3>Tailored Resume</h3>
                {!selectedApplicant.resumeUrl ? (
                  <p className="console-row-meta">No resume attached.</p>
                ) : selectedApplicant.resumeUrl.startsWith('/api/documents/') ? (
                  <>
                    <div className="drawer-actions-row">
                      {resumeBlobUrl && (
                        <>
                          <a
                            href={resumeBlobUrl}
                            download={`${applicantDisplayName(selectedApplicant).replace(/\s+/g, '_')}_Resume.pdf`}
                            className="console-btn console-btn--primary"
                          >
                            <Download size={14} />
                            Download PDF
                          </a>
                          <a
                            href={resumeBlobUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="console-btn console-btn--ghost"
                          >
                            <ExternalLink size={14} />
                            Open Full Tab
                          </a>
                        </>
                      )}
                    </div>
                    {resumeLoading && (
                      <p className="console-row-meta">Loading PDF preview...</p>
                    )}
                    {resumeError && (
                      <p className="console-row-meta" style={{ color: '#ef4444' }}>
                        {resumeError}
                      </p>
                    )}
                    {resumeBlobUrl && (
                      <iframe
                        title="Applicant Resume Preview"
                        src={resumeBlobUrl}
                        className="drawer-resume-frame"
                      />
                    )}
                  </>
                ) : (
                  <a
                    href={selectedApplicant.resumeUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="console-btn console-btn--ghost"
                    style={{ width: 'fit-content' }}
                  >
                    <FileText size={14} />
                    Open External Resume
                    <ExternalLink size={13} />
                  </a>
                )}
              </div>

              {selectedApplicant.portfolioUrl && (
                <div className="drawer-section">
                  <h3>Portfolio / GitHub</h3>
                  <a
                    href={selectedApplicant.portfolioUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="console-btn console-btn--ghost"
                    style={{ width: 'fit-content' }}
                  >
                    <ExternalLink size={14} />
                    {selectedApplicant.portfolioUrl}
                  </a>
                </div>
              )}

              {selectedApplicant.coverLetter && (
                <div className="drawer-section">
                  <h3>Cover Letter</h3>
                  <p className="drawer-text-box">
                    {selectedApplicant.coverLetter}
                  </p>
                </div>
              )}

              {selectedApplicant.notes && (
                <div className="drawer-section">
                  <h3>Candidate Notes</h3>
                  <p className="drawer-text-box">{selectedApplicant.notes}</p>
                </div>
              )}
            </div>
          </aside>
        </div>
      )}
    </main>
  )
}

export default RecruiterWorkspacePage
