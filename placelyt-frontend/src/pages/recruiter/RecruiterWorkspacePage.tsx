import { useEffect, useState, type FormEvent } from 'react'
import axios from 'axios'
import {
  AlertCircle,
  Briefcase,
  CheckCircle2,
  Plus,
  Trash2,
  Users,
} from 'lucide-react'
import { useAuth } from '../../context/useAuth'
import {
  getApplicationsForCompany,
  updateApplicationStatus,
} from '../../services/application/applicationService'
import {
  createJob,
  deleteJob,
  getJobsByCompany,
} from '../../services/job/jobService'
import type { Application, ApplicationStatus } from '../../types/application'
import type { ApplicationMode, Job } from '../../types/job'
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

function RecruiterWorkspacePage() {
  const { user } = useAuth()
  const [activeTab, setActiveTab] = useState<RecruiterTab>('jobs')
  const [jobs, setJobs] = useState<Job[]>([])
  const [applications, setApplications] = useState<Application[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  // Post job form state
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [employmentType, setEmploymentType] = useState('FULL_TIME')
  const [workMode, setWorkMode] = useState('HYBRID')
  const [location, setLocation] = useState('Bengaluru, India')
  const [minimumSalary, setMinimumSalary] = useState('')
  const [maximumSalary, setMaximumSalary] = useState('')
  const [minimumCgpa, setMinimumCgpa] = useState('7.0')
  const [eligibleGraduationYear, setEligibleGraduationYear] = useState('2027')
  const [applicationDeadline, setApplicationDeadline] = useState('')
  const [applicationMode, setApplicationMode] =
    useState<ApplicationMode>('IN_PLATFORM')
  const [externalApplyUrl, setExternalApplyUrl] = useState('')
  const [requireResume, setRequireResume] = useState(true)
  const [requireCoverLetter, setRequireCoverLetter] = useState(false)
  const [requirePortfolioUrl, setRequirePortfolioUrl] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const loadWorkspace = async () => {
    if (!user?.companyId) {
      setLoading(false)
      return
    }
    try {
      setLoading(true)
      setError('')
      const [companyJobs, companyApps] = await Promise.all([
        getJobsByCompany(user.companyId),
        getApplicationsForCompany().catch(() => [] as Application[]),
      ])
      setJobs(companyJobs)
      setApplications(companyApps)
    } catch {
      setError('Unable to load your recruiter workspace right now.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadWorkspace()
  }, [user?.companyId])

  const handleCreateJob = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!user?.companyId) return
    setError('')
    setSuccess('')
    setSubmitting(true)

    try {
      const created = await createJob(user.companyId, {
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
        applicationDeadline: applicationDeadline || undefined,
        status: 'OPEN',
        applicationMode,
        externalApplyUrl:
          applicationMode === 'EXTERNAL_PORTAL'
            ? externalApplyUrl.trim()
            : undefined,
        requireResume,
        requireCoverLetter,
        requirePortfolioUrl,
      })
      setJobs((prev) => [created, ...prev])
      setTitle('')
      setDescription('')
      setExternalApplyUrl('')
      setSuccess(`Posted "${created.title}" successfully.`)
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.data?.message) {
        setError(String(err.response.data.message))
      } else {
        setError('Could not publish job. Check all fields and try again.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  const handleDeleteJob = async (jobId: number) => {
    setError('')
    setSuccess('')
    try {
      await deleteJob(jobId)
      setJobs((prev) => prev.filter((j) => j.id !== jobId))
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

  return (
    <main className="console-page">
      <header className="console-header">
        <div>
          <p className="console-eyebrow">Recruiter Desk</p>
          <h1>{user?.companyName || 'Recruiter'} Workspace</h1>
          <p className="console-subtitle">
            Publish in-platform or external-portal roles and manage your applicant
            pipeline with automatic Inbox & Email updates.
          </p>
        </div>
      </header>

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
          <section className="console-card">
            <h2>Post a New Role</h2>
            <form className="console-form-grid" onSubmit={handleCreateJob}>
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
                />
              </div>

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
                <button
                  type="submit"
                  className="console-btn console-btn--primary"
                  disabled={submitting}
                  style={{ width: 'fit-content' }}
                >
                  <Plus size={15} />
                  {submitting ? 'Publishing...' : 'Publish Job'}
                </button>
              </div>
            </form>
          </section>

          <section className="console-card">
            <h2>Active Listings</h2>
            {jobs.length === 0 ? (
              <p className="console-empty">No jobs posted for your company yet.</p>
            ) : (
              <div className="console-list">
                {jobs.map((job) => (
                  <div key={job.id} className="console-row">
                    <div className="console-row-main">
                      <span className="console-row-title">{job.title}</span>
                      <span className="console-row-meta">
                        {job.location} · {job.workMode} ·{' '}
                        {job.applicationMode === 'EXTERNAL_PORTAL'
                          ? 'External Portal'
                          : 'In-Platform'}
                      </span>
                    </div>
                    <div className="console-row-actions">
                      <span className="console-pill">{job.status}</span>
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
                ))}
              </div>
            )}
          </section>
        </>
      ) : (
        <section className="console-card">
          <h2>Applicant Pipeline</h2>
          {applications.length === 0 ? (
            <p className="console-empty">
              No student applications received yet.
            </p>
          ) : (
            <div className="console-list">
              {applications.map((app) => (
                <div key={app.id} className="console-row">
                  <div className="console-row-main">
                    <span className="console-row-title">
                      {app.jobTitle} — Student #{app.userId}
                    </span>
                    <span className="console-row-meta">
                      Applied {new Date(app.appliedAt).toLocaleDateString('en-IN')}
                      {app.resumeUrl ? ' · Resume attached' : ''}
                    </span>
                  </div>
                  <div className="console-row-actions">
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
                      {PIPELINE_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st.replaceAll('_', ' ')}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </main>
  )
}

export default RecruiterWorkspacePage
