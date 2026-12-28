import { useEffect, useState, type FormEvent } from 'react'
import axios from 'axios'
import {
  AlertCircle,
  Briefcase,
  CheckCircle2,
  FileCheck2,
  Plus,
  ShieldCheck,
  Trash2,
  UserCheck,
  XCircle,
} from 'lucide-react'
import {
  createJob,
  deleteJob,
  getAllJobs,
} from '../../services/job/jobService'
import {
  getCompanies,
  getPendingDocumentsForAdmin,
  getPendingRecruiters,
  reviewRecruiter,
  reviewStudentDocument,
} from '../../services/recruiter/recruiterService'
import type { ApplicationMode, Job } from '../../types/job'
import type { Company, RecruiterReview } from '../../types/recruiter'
import type { StudentDocument } from '../../types/verification'
import '../workspace/WorkspaceConsole.css'

type AdminTab = 'recruiters' | 'documents' | 'jobs'

function AdminConsolePage() {
  const [activeTab, setActiveTab] = useState<AdminTab>('recruiters')
  const [pendingRecruiters, setPendingRecruiters] = useState<RecruiterReview[]>([])
  const [pendingDocs, setPendingDocs] = useState<StudentDocument[]>([])
  const [companies, setCompanies] = useState<Company[]>([])
  const [jobs, setJobs] = useState<Job[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  // Curated job form state
  const [selectedCompanyId, setSelectedCompanyId] = useState('')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [employmentType, setEmploymentType] = useState('FULL_TIME')
  const [workMode, setWorkMode] = useState('HYBRID')
  const [location, setLocation] = useState('Bengaluru, India')
  const [applicationMode, setApplicationMode] =
    useState<ApplicationMode>('EXTERNAL_PORTAL')
  const [externalApplyUrl, setExternalApplyUrl] = useState('')
  const [minimumCgpa, setMinimumCgpa] = useState('7.0')
  const [eligibleGraduationYear, setEligibleGraduationYear] = useState('2027')
  const [submittingJob, setSubmittingJob] = useState(false)

  const loadAll = async () => {
    try {
      setLoading(true)
      setError('')
      const [recList, docList, compList, jobList] = await Promise.all([
        getPendingRecruiters().catch(() => [] as RecruiterReview[]),
        getPendingDocumentsForAdmin().catch(() => [] as StudentDocument[]),
        getCompanies().catch(() => [] as Company[]),
        getAllJobs().catch(() => [] as Job[]),
      ])
      setPendingRecruiters(recList)
      setPendingDocs(docList)
      setCompanies(compList)
      setJobs(jobList)
      if (compList.length > 0 && !selectedCompanyId) {
        setSelectedCompanyId(String(compList[0].id))
      }
    } catch {
      setError('Unable to load Admin Console data.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadAll()
  }, [])

  const handleRecruiterReview = async (
    recruiterId: number,
    status: 'APPROVED' | 'REJECTED',
  ) => {
    setError('')
    setSuccess('')
    try {
      await reviewRecruiter(recruiterId, status)
      setPendingRecruiters((prev) => prev.filter((r) => r.id !== recruiterId))
      setSuccess(
        status === 'APPROVED'
          ? 'Recruiter approved and company email domain activated.'
          : 'Recruiter request rejected.',
      )
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.data?.message) {
        setError(String(err.response.data.message))
      } else {
        setError('Could not review recruiter.')
      }
    }
  }

  const handleDocReview = async (
    docId: number,
    status: 'VERIFIED' | 'REJECTED',
  ) => {
    setError('')
    setSuccess('')
    let reason: string | undefined
    if (status === 'REJECTED') {
      const entered = window.prompt('Enter rejection reason for the student:')
      if (!entered || !entered.trim()) return
      reason = entered.trim()
    }
    try {
      await reviewStudentDocument(docId, status, reason)
      setPendingDocs((prev) => prev.filter((d) => d.id !== docId))
      setSuccess(
        status === 'VERIFIED'
          ? 'Document verified and student notified.'
          : 'Document rejected with feedback sent to student.',
      )
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.data?.message) {
        setError(String(err.response.data.message))
      } else {
        setError('Could not review document.')
      }
    }
  }

  const handleCreateCuratedJob = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!selectedCompanyId) return
    setError('')
    setSuccess('')
    setSubmittingJob(true)

    try {
      const created = await createJob(Number(selectedCompanyId), {
        title: title.trim(),
        description: description.trim(),
        employmentType,
        workMode,
        location: location.trim(),
        minimumCgpa: minimumCgpa ? Number(minimumCgpa) : undefined,
        eligibleGraduationYear: eligibleGraduationYear
          ? Number(eligibleGraduationYear)
          : undefined,
        status: 'OPEN',
        applicationMode,
        externalApplyUrl:
          applicationMode === 'EXTERNAL_PORTAL'
            ? externalApplyUrl.trim()
            : undefined,
        requireResume: true,
        requireCoverLetter: false,
        requirePortfolioUrl: false,
      })
      setJobs((prev) => [created, ...prev])
      setTitle('')
      setDescription('')
      setExternalApplyUrl('')
      setSuccess(`Curated job "${created.title}" published.`)
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.data?.message) {
        setError(String(err.response.data.message))
      } else {
        setError('Could not publish curated job.')
      }
    } finally {
      setSubmittingJob(false)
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
      setError('Could not delete job.')
    }
  }

  return (
    <main className="console-page">
      <header className="console-header">
        <div>
          <p className="console-eyebrow">Admin & TPO Hub</p>
          <h1>Placelyt Admin Console</h1>
          <p className="console-subtitle">
            Approve recruiters, verify student academic documents, and publish
            curated off-campus or campus drives.
          </p>
        </div>
      </header>

      <div className="console-tabs" role="tablist">
        <button
          type="button"
          className={`console-tab ${activeTab === 'recruiters' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('recruiters')}
        >
          <UserCheck size={15} />
          Recruiter Approvals
          <span className="console-tab-count">{pendingRecruiters.length}</span>
        </button>
        <button
          type="button"
          className={`console-tab ${activeTab === 'documents' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('documents')}
        >
          <ShieldCheck size={15} />
          Document Queue
          <span className="console-tab-count">{pendingDocs.length}</span>
        </button>
        <button
          type="button"
          className={`console-tab ${activeTab === 'jobs' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('jobs')}
        >
          <Briefcase size={15} />
          Curated Jobs
          <span className="console-tab-count">{jobs.length}</span>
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
          <p className="console-empty">Loading Admin Console...</p>
        </section>
      ) : activeTab === 'recruiters' ? (
        <section className="console-card">
          <h2>Pending Recruiter Requests</h2>
          {pendingRecruiters.length === 0 ? (
            <p className="console-empty">No pending recruiter approvals right now.</p>
          ) : (
            <div className="console-list">
              {pendingRecruiters.map((rec) => (
                <div key={rec.id} className="console-row">
                  <div className="console-row-main">
                    <span className="console-row-title">
                      {rec.name} — {rec.companyName || 'Unassigned Company'}
                    </span>
                    <span className="console-row-meta">{rec.email}</span>
                  </div>
                  <div className="console-row-actions">
                    <span
                      className={`console-pill ${rec.emailVerified ? 'is-teal' : 'is-amber'}`}
                    >
                      {rec.emailVerified ? 'Email Verified' : 'Awaiting Email'}
                    </span>
                    <button
                      type="button"
                      className="console-btn console-btn--success"
                      disabled={!rec.emailVerified}
                      onClick={() => void handleRecruiterReview(rec.id, 'APPROVED')}
                    >
                      <CheckCircle2 size={14} />
                      Approve
                    </button>
                    <button
                      type="button"
                      className="console-btn console-btn--danger"
                      onClick={() => void handleRecruiterReview(rec.id, 'REJECTED')}
                    >
                      <XCircle size={14} />
                      Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      ) : activeTab === 'documents' ? (
        <section className="console-card">
          <h2>Pending Student Document Verifications</h2>
          {pendingDocs.length === 0 ? (
            <p className="console-empty">No pending student documents to review.</p>
          ) : (
            <div className="console-list">
              {pendingDocs.map((doc) => (
                <div key={doc.id ?? doc.documentType} className="console-row">
                  <div className="console-row-main">
                    <span className="console-row-title">{doc.displayName}</span>
                    <span className="console-row-meta">
                      {doc.originalFilename || 'Uploaded file'}
                      {doc.uploadedAt
                        ? ` · Uploaded ${new Date(doc.uploadedAt).toLocaleDateString('en-IN')}`
                        : ''}
                    </span>
                  </div>
                  <div className="console-row-actions">
                    {doc.id !== null && (
                      <>
                        <button
                          type="button"
                          className="console-btn console-btn--success"
                          onClick={() => void handleDocReview(doc.id!, 'VERIFIED')}
                        >
                          <FileCheck2 size={14} />
                          Verify
                        </button>
                        <button
                          type="button"
                          className="console-btn console-btn--danger"
                          onClick={() => void handleDocReview(doc.id!, 'REJECTED')}
                        >
                          <XCircle size={14} />
                          Reject
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      ) : (
        <>
          <section className="console-card">
            <h2>Publish Curated Off-Campus or Campus Drive</h2>
            <form className="console-form-grid" onSubmit={handleCreateCuratedJob}>
              <div className="console-field">
                <label htmlFor="admin-company">Company</label>
                <select
                  id="admin-company"
                  className="console-select"
                  value={selectedCompanyId}
                  onChange={(e) => setSelectedCompanyId(e.target.value)}
                  required
                >
                  {companies.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="console-field">
                <label htmlFor="admin-job-title">Role Title</label>
                <input
                  id="admin-job-title"
                  className="console-input"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Graduate Software Engineer (2027)"
                  required
                />
              </div>

              <div className="console-field">
                <label htmlFor="admin-app-mode">Application Mode</label>
                <select
                  id="admin-app-mode"
                  className="console-select"
                  value={applicationMode}
                  onChange={(e) =>
                    setApplicationMode(e.target.value as ApplicationMode)
                  }
                >
                  <option value="EXTERNAL_PORTAL">
                    External Company Portal (Off-Campus)
                  </option>
                  <option value="IN_PLATFORM">In-Platform (Campus Drive)</option>
                </select>
              </div>

              <div className="console-field">
                <label htmlFor="admin-location">Location</label>
                <input
                  id="admin-location"
                  className="console-input"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  required
                />
              </div>

              {applicationMode === 'EXTERNAL_PORTAL' && (
                <div className="console-field is-full">
                  <label htmlFor="admin-ext-url">Official Career Portal URL</label>
                  <input
                    id="admin-ext-url"
                    className="console-input"
                    type="url"
                    placeholder="Paste official company career portal link"
                    value={externalApplyUrl}
                    onChange={(e) => setExternalApplyUrl(e.target.value)}
                    required
                  />
                </div>
              )}

              <div className="console-field">
                <label htmlFor="admin-type">Employment Type</label>
                <select
                  id="admin-type"
                  className="console-select"
                  value={employmentType}
                  onChange={(e) => setEmploymentType(e.target.value)}
                >
                  <option value="FULL_TIME">Full Time</option>
                  <option value="INTERNSHIP">Internship</option>
                </select>
              </div>

              <div className="console-field">
                <label htmlFor="admin-mode">Work Mode</label>
                <select
                  id="admin-mode"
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
                <label htmlFor="admin-cgpa">Min CGPA</label>
                <input
                  id="admin-cgpa"
                  className="console-input"
                  type="number"
                  step="0.1"
                  value={minimumCgpa}
                  onChange={(e) => setMinimumCgpa(e.target.value)}
                />
              </div>

              <div className="console-field">
                <label htmlFor="admin-grad">Eligible Graduation Year</label>
                <input
                  id="admin-grad"
                  className="console-input"
                  type="number"
                  value={eligibleGraduationYear}
                  onChange={(e) => setEligibleGraduationYear(e.target.value)}
                />
              </div>

              <div className="console-field is-full">
                <label htmlFor="admin-desc">Description</label>
                <textarea
                  id="admin-desc"
                  className="console-textarea"
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Role summary, eligibility details, and selection rounds..."
                  required
                />
              </div>

              <div className="console-field is-full">
                <button
                  type="submit"
                  className="console-btn console-btn--primary"
                  disabled={submittingJob}
                  style={{ width: 'fit-content' }}
                >
                  <Plus size={15} />
                  {submittingJob ? 'Publishing...' : 'Publish Curated Job'}
                </button>
              </div>
            </form>
          </section>

          <section className="console-card">
            <h2>All Platform Jobs</h2>
            <div className="console-list">
              {jobs.map((job) => (
                <div key={job.id} className="console-row">
                  <div className="console-row-main">
                    <span className="console-row-title">
                      {job.title} — {job.companyName}
                    </span>
                    <span className="console-row-meta">
                      {job.location} ·{' '}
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
          </section>
        </>
      )}
    </main>
  )
}

export default AdminConsolePage
