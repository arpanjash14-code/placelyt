import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import axios from 'axios'
import {
  AlertCircle,
  ArrowLeft,
  Bookmark,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  MapPin,
  Send,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Upload,
  XCircle,
} from 'lucide-react'
import { useAuth } from '../../context/useAuth'
import {
  createApplication,
  getApplicationsByUser,
  withdrawApplication,
} from '../../services/application/applicationService'
import { checkEligibility } from '../../services/eligibility/eligibilityService'
import { getJobById } from '../../services/job/jobService'
import {
  getSavedJobs,
  saveJob,
  unsaveJob,
} from '../../services/saved-job/savedJobService'
import { uploadApplicationResume } from '../../services/verification/verificationService'
import type { Application } from '../../types/application'
import type { EligibilityResponse } from '../../types/eligibility'
import type { Job } from '../../types/job'
import type { SavedJobResponse } from '../../types/savedJob'
import './JobDetailsPage.css'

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

const formatSalaryRange = (min: number | null, max: number | null): string => {
  if (min !== null && max !== null) {
    return `${formatMoney(min)} – ${formatMoney(max)}`
  }
  if (min !== null) return `From ${formatMoney(min)}`
  if (max !== null) return `Up to ${formatMoney(max)}`
  return 'Not specified'
}

const formatDate = (value: string | null): string => {
  if (!value) return 'Not specified'
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return value
  return parsed.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

function JobDetailsPage() {
  const { jobId } = useParams<{ jobId: string }>()
  const { user } = useAuth()

  const [job, setJob] = useState<Job | null>(null)
  const [eligibility, setEligibility] = useState<EligibilityResponse | null>(null)
  const [application, setApplication] = useState<Application | null>(null)
  const [isSaved, setIsSaved] = useState(false)
  const [isTogglingSave, setIsTogglingSave] = useState(false)

  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  const [resumeUrl, setResumeUrl] = useState('')
  const [uploadingResume, setUploadingResume] = useState(false)
  const [uploadedResumeName, setUploadedResumeName] = useState('')
  const [portfolioUrl, setPortfolioUrl] = useState('')
  const [coverLetter, setCoverLetter] = useState('')
  const [notes, setNotes] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isWithdrawing, setIsWithdrawing] = useState(false)
  const [confirmWithdraw, setConfirmWithdraw] = useState(false)
  const [actionError, setActionError] = useState('')
  const [actionSuccess, setActionSuccess] = useState('')

  useEffect(() => {
    const fetchJobData = async () => {
      if (!jobId || !/^\d+$/.test(jobId)) {
        setError('Invalid job ID.')
        setIsLoading(false)
        return
      }

      const numericJobId = Number(jobId)

      try {
        setIsLoading(true)
        setError('')
        setActionError('')
        setActionSuccess('')
        setConfirmWithdraw(false)

        const [jobData, eligibilityData, userApps, savedJobs] = await Promise.all([
          getJobById(numericJobId),
          user?.id
            ? checkEligibility(user.id, numericJobId).catch(() => null)
            : Promise.resolve(null),
          user?.id
            ? getApplicationsByUser(user.id).catch(() => [] as Application[])
            : Promise.resolve([] as Application[]),
          user?.id
            ? getSavedJobs().catch(() => [] as SavedJobResponse[])
            : Promise.resolve([] as SavedJobResponse[]),
        ])

        setJob(jobData)
        setEligibility(eligibilityData)
        const existingApp =
          userApps.find((app) => app.jobId === numericJobId) ?? null
        setApplication(existingApp)
        setIsSaved(savedJobs.some((item) => item.jobId === numericJobId))
      } catch (err) {
        if (axios.isAxiosError(err) && err.response?.status === 404) {
          setError('Job not found.')
        } else {
          setError('Unable to load job details. Please try again.')
        }
      } finally {
        setIsLoading(false)
      }
    }

    void fetchJobData()
  }, [jobId, user?.id])

  const missingSkillSet = useMemo(() => {
    const set = new Set<string>()
    for (const skill of eligibility?.missingSkills ?? []) {
      set.add(skill.toLowerCase())
    }
    return set
  }, [eligibility])

  const handleResumeUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    setActionError('')
    setUploadingResume(true)

    try {
      const uploaded = await uploadApplicationResume(file)
      setResumeUrl(uploaded.resumeUrl)
      setUploadedResumeName(uploaded.originalFilename)
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.data?.message) {
        setActionError(String(err.response.data.message))
      } else {
        setActionError('Resume upload failed. Please select a PDF under 5 MB.')
      }
    } finally {
      setUploadingResume(false)
    }
  }

  const handleApply = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!user?.id || !job) return

    setActionError('')
    setActionSuccess('')
    setIsSubmitting(true)

    try {
      const created = await createApplication(user.id, job.id, {
        resumeUrl: resumeUrl.trim() || undefined,
        portfolioUrl: portfolioUrl.trim() || undefined,
        coverLetter: coverLetter.trim() || undefined,
        notes: notes.trim() || undefined,
      })
      setApplication(created)
      setResumeUrl('')
      setUploadedResumeName('')
      setPortfolioUrl('')
      setCoverLetter('')
      setNotes('')
      setActionSuccess('Application submitted and added to your pipeline.')
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.data?.message) {
        setActionError(String(err.response.data.message))
      } else {
        setActionError('Unable to submit application. You may have already applied.')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleWithdraw = async () => {
    if (!application) return

    setActionError('')
    setActionSuccess('')
    setIsWithdrawing(true)

    try {
      await withdrawApplication(application.id)
      setApplication(null)
      setConfirmWithdraw(false)
      setActionSuccess('Application withdrawn.')
    } catch {
      setActionError('Unable to withdraw application right now. Please try again.')
    } finally {
      setIsWithdrawing(false)
    }
  }

  const handleToggleSave = async () => {
    if (!job || isTogglingSave) return

    setIsTogglingSave(true)
    setActionError('')

    try {
      if (isSaved) {
        await unsaveJob(job.id)
        setIsSaved(false)
      } else {
        await saveJob(job.id)
        setIsSaved(true)
      }
    } catch {
      setActionError('Unable to update saved job right now. Please try again.')
    } finally {
      setIsTogglingSave(false)
    }
  }

  if (isLoading) {
    return (
      <main className="job-details-page">
        <Link to="/jobs" className="job-details-back">
          <ArrowLeft size={16} />
          Back to jobs
        </Link>
        <div className="jd-state-card" aria-busy="true">
          <p>Loading role details and eligibility check...</p>
        </div>
      </main>
    )
  }

  if (error || !job) {
    return (
      <main className="job-details-page">
        <Link to="/jobs" className="job-details-back">
          <ArrowLeft size={16} />
          Back to jobs
        </Link>
        <div className="jd-state-card" role="alert">
          <AlertCircle size={28} />
          <h1>{error || 'Job not found'}</h1>
          <p>This listing may have been removed or the link is invalid.</p>
        </div>
      </main>
    )
  }

  const isJobOpen = job.status?.toUpperCase() === 'OPEN'

  const eligibilityRows = eligibility
    ? [
        { label: 'CGPA Requirement', passed: eligibility.cgpaEligible },
        { label: 'Degree Match', passed: eligibility.degreeEligible },
        { label: 'Branch Match', passed: eligibility.branchEligible },
        { label: 'Graduation Year', passed: eligibility.graduationYearEligible },
        { label: 'Required Skills', passed: eligibility.skillsEligible },
      ]
    : []

  return (
    <main className="job-details-page">
      <Link to="/jobs" className="job-details-back">
        <ArrowLeft size={16} />
        Back to jobs
      </Link>

      <div className="job-details-grid">
        {/* Left Column — Editorial Overview */}
        <div className="job-details-main">
          <section className="jd-card jd-hero">
            <div className="jd-hero__top">
              <div>
                <h1 className="jd-hero__title">{job.title}</h1>
                <div className="jd-hero__company">
                  <Building2 size={17} />
                  <span>{job.companyName}</span>
                </div>
              </div>
              <div className="jd-hero__badges">
                <button
                  type="button"
                  className={`jd-save-btn ${isSaved ? 'jd-save-btn--saved' : ''}`}
                  onClick={() => void handleToggleSave()}
                  disabled={isTogglingSave}
                  aria-pressed={isSaved}
                >
                  <Bookmark size={15} fill={isSaved ? 'currentColor' : 'none'} />
                  {isSaved ? 'Saved' : 'Save Job'}
                </button>
                <span
                  className={`jd-status-pill ${isJobOpen ? '' : 'jd-status-pill--closed'}`}
                >
                  {formatLabel(job.status || 'OPEN')}
                </span>
              </div>
            </div>

            <div className="jd-meta-row">
              <span className="jd-meta-item">
                <MapPin size={15} />
                {job.location}
              </span>
              <span className="jd-meta-item">
                <Briefcase size={15} />
                {formatLabel(job.employmentType)}
              </span>
              <span className="jd-meta-item">
                <Clock size={15} />
                {formatLabel(job.workMode)}
              </span>
              <span className="jd-meta-item">
                <strong>
                  {formatSalaryRange(job.minimumSalary, job.maximumSalary)}
                </strong>
              </span>
              {job.applicationDeadline && (
                <span className="jd-meta-item">
                  <Calendar size={15} />
                  Apply by {formatDate(job.applicationDeadline)}
                </span>
              )}
            </div>
          </section>

          <section className="jd-card">
            <h2 className="jd-section-title">Role Description</h2>
            <p className="jd-description">
              {job.description || 'No description provided for this role yet.'}
            </p>
          </section>

          <section className="jd-card">
            <h2 className="jd-section-title">Academic & Eligibility Criteria</h2>
            <div className="jd-criteria-grid">
              <div className="jd-criterion">
                <span className="jd-criterion__label">Minimum CGPA</span>
                <span className="jd-criterion__value">
                  {job.minimumCgpa ?? 'Not specified'}
                </span>
              </div>
              <div className="jd-criterion">
                <span className="jd-criterion__label">Required Degree</span>
                <span className="jd-criterion__value">
                  {job.requiredDegree ?? 'Any degree'}
                </span>
              </div>
              <div className="jd-criterion">
                <span className="jd-criterion__label">Graduation Year</span>
                <span className="jd-criterion__value">
                  {job.eligibleGraduationYear ?? 'Any batch'}
                </span>
              </div>
              <div className="jd-criterion">
                <span className="jd-criterion__label">Eligible Branches</span>
                <span className="jd-criterion__value">
                  {job.eligibleBranches?.length
                    ? job.eligibleBranches.join(', ')
                    : 'All branches'}
                </span>
              </div>
            </div>
          </section>

          <section className="jd-card">
            <h2 className="jd-section-title">Required Skills</h2>
            {job.requiredSkills?.length ? (
              <div className="jd-skills-wrap">
                {job.requiredSkills.map((skill) => {
                  const isMissing = eligibility
                    ? missingSkillSet.has(skill.toLowerCase())
                    : false
                  const chipClass = eligibility
                    ? isMissing
                      ? 'jd-skill-chip jd-skill-chip--missing'
                      : 'jd-skill-chip jd-skill-chip--matched'
                    : 'jd-skill-chip'

                  return (
                    <span className={chipClass} key={skill}>
                      {eligibility &&
                        (isMissing ? (
                          <XCircle size={13} />
                        ) : (
                          <CheckCircle2 size={13} />
                        ))}
                      {skill}
                    </span>
                  )
                })}
              </div>
            ) : (
              <p className="jd-description">No specific skills listed.</p>
            )}
          </section>
        </div>

        {/* Right Column — Sticky Eligibility & Application Panel */}
        <aside className="job-details-sidebar">
          {eligibility && (
            <section className="jd-card" aria-label="Deterministic eligibility check">
              <h2 className="jd-section-title">Eligibility Check</h2>

              <div
                className={`jd-elig-banner ${
                  eligibility.eligible
                    ? 'jd-elig-banner--pass'
                    : 'jd-elig-banner--fail'
                }`}
              >
                {eligibility.eligible ? (
                  <>
                    <ShieldCheck size={20} />
                    <span>You meet all criteria</span>
                  </>
                ) : (
                  <>
                    <ShieldAlert size={20} />
                    <span>Some criteria not met</span>
                  </>
                )}
              </div>

              <ul className="jd-elig-list">
                {eligibilityRows.map((row) => (
                  <li className="jd-elig-row" key={row.label}>
                    <span>{row.label}</span>
                    <span
                      className={`jd-elig-tag ${
                        row.passed ? 'jd-elig-tag--pass' : 'jd-elig-tag--fail'
                      }`}
                    >
                      {row.passed ? (
                        <>
                          <CheckCircle2 size={14} />
                          Pass
                        </>
                      ) : (
                        <>
                          <XCircle size={14} />
                          Gap
                        </>
                      )}
                    </span>
                  </li>
                ))}
              </ul>

              {eligibility.reasons?.length > 0 && (
                <div className="jd-elig-reasons">
                  <strong>Notes:</strong>
                  <ul>
                    {eligibility.reasons.map((reason) => (
                      <li key={reason}>{reason}</li>
                    ))}
                  </ul>
                </div>
              )}
            </section>
          )}

          <section className="jd-card" aria-label="Application status">
            <h2 className="jd-section-title">Application</h2>

            {actionError && (
              <p className="jd-feedback jd-feedback--error" role="alert">
                {actionError}
              </p>
            )}
            {actionSuccess && (
              <p className="jd-feedback jd-feedback--success" role="status">
                {actionSuccess}
              </p>
            )}

            {application ? (
              <div className="jd-app-summary">
                <div>
                  <span className="jd-status-pill">
                    <CheckCircle2 size={13} />
                    {formatLabel(application.status)}
                  </span>
                </div>

                <p className="jd-app-meta">
                  Applied on {formatDate(application.appliedAt)}
                </p>

                {application.resumeUrl && (
                  <a
                    href={application.resumeUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="job-details-back"
                  >
                    View submitted resume
                    <ExternalLink size={14} />
                  </a>
                )}

                {application.portfolioUrl && (
                  <a
                    href={application.portfolioUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="job-details-back"
                  >
                    View submitted portfolio
                    <ExternalLink size={14} />
                  </a>
                )}

                {application.notes && (
                  <p className="jd-app-notes">{application.notes}</p>
                )}

                {!confirmWithdraw ? (
                  <button
                    type="button"
                    className="jd-btn jd-btn--danger-outline"
                    onClick={() => setConfirmWithdraw(true)}
                  >
                    <Trash2 size={15} />
                    Withdraw Application
                  </button>
                ) : (
                  <div className="jd-confirm-row">
                    <button
                      type="button"
                      className="jd-btn jd-btn--ghost"
                      onClick={() => setConfirmWithdraw(false)}
                      disabled={isWithdrawing}
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      className="jd-btn jd-btn--danger-outline"
                      onClick={() => void handleWithdraw()}
                      disabled={isWithdrawing}
                    >
                      {isWithdrawing ? 'Withdrawing...' : 'Confirm'}
                    </button>
                  </div>
                )}
              </div>
            ) : job.applicationMode === 'EXTERNAL_PORTAL' ? (
              <div className="jd-external-box">
                <span className="jd-external-badge">
                  <ExternalLink size={13} />
                  External Company Portal
                </span>
                <p className="jd-app-meta">
                  {job.companyName} manages applications for this role on their
                  own career portal.
                </p>
                {isJobOpen && job.externalApplyUrl ? (
                  <a
                    href={job.externalApplyUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="jd-btn jd-btn--primary jd-btn--link"
                  >
                    Apply on Company Portal
                    <ExternalLink size={15} />
                  </a>
                ) : (
                  <button
                    type="button"
                    className="jd-btn jd-btn--primary"
                    disabled
                  >
                    {isJobOpen ? 'Portal Link Unavailable' : 'Applications Closed'}
                  </button>
                )}
              </div>
            ) : (
              <form className="jd-apply-form" onSubmit={handleApply}>
                <div className="jd-form-field">
                  <label htmlFor="resume-url">
                    Resume Link or PDF {job.requireResume ? '(required)' : '(optional)'}
                  </label>
                  <input
                    id="resume-url"
                    className="jd-input"
                    type="text"
                    placeholder="https://drive.google.com/... or upload a tailored PDF"
                    value={resumeUrl}
                    onChange={(event) => setResumeUrl(event.target.value)}
                    required={Boolean(job.requireResume)}
                    disabled={!isJobOpen || isSubmitting}
                  />
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '0.6rem',
                      marginTop: '0.35rem',
                    }}
                  >
                    <label
                      htmlFor="job-resume-file"
                      className="jd-btn jd-btn--ghost"
                      style={{
                        cursor: !isJobOpen || isSubmitting || uploadingResume ? 'not-allowed' : 'pointer',
                        fontSize: '0.82rem',
                        padding: '0.35rem 0.65rem',
                        opacity: !isJobOpen || isSubmitting || uploadingResume ? 0.6 : 1,
                      }}
                    >
                      <Upload size={14} />
                      {uploadingResume ? 'Uploading PDF...' : 'Upload tailored PDF'}
                    </label>
                    <input
                      id="job-resume-file"
                      type="file"
                      accept="application/pdf"
                      onChange={(event) => void handleResumeUpload(event)}
                      disabled={!isJobOpen || isSubmitting || uploadingResume}
                      style={{ display: 'none' }}
                    />
                    {uploadedResumeName && (
                      <span style={{ fontSize: '0.8rem', color: '#0f766e', fontWeight: 500 }}>
                        {uploadedResumeName} ready
                      </span>
                    )}
                  </div>
                </div>

                <div className="jd-form-field">
                  <label htmlFor="portfolio-url">
                    Portfolio / GitHub URL{' '}
                    {job.requirePortfolioUrl ? '(required)' : '(optional)'}
                  </label>
                  <input
                    id="portfolio-url"
                    className="jd-input"
                    type="url"
                    placeholder="https://github.com/..."
                    value={portfolioUrl}
                    onChange={(event) => setPortfolioUrl(event.target.value)}
                    required={Boolean(job.requirePortfolioUrl)}
                    disabled={!isJobOpen || isSubmitting}
                  />
                </div>

                {job.requireCoverLetter && (
                  <div className="jd-form-field">
                    <label htmlFor="cover-letter">Cover Letter (required)</label>
                    <textarea
                      id="cover-letter"
                      className="jd-textarea"
                      placeholder="Briefly explain why you're a strong fit for this role..."
                      value={coverLetter}
                      onChange={(event) => setCoverLetter(event.target.value)}
                      required
                      disabled={!isJobOpen || isSubmitting}
                    />
                  </div>
                )}

                <div className="jd-form-field">
                  <label htmlFor="apply-notes">Notes / Cover Note (optional)</label>
                  <textarea
                    id="apply-notes"
                    className="jd-textarea"
                    placeholder="Referral info, prep notes, or tailored pitch..."
                    value={notes}
                    onChange={(event) => setNotes(event.target.value)}
                    disabled={!isJobOpen || isSubmitting}
                  />
                </div>

                <button
                  type="submit"
                  className="jd-btn jd-btn--primary"
                  disabled={!isJobOpen || isSubmitting}
                >
                  <Send size={15} />
                  {!isJobOpen
                    ? 'Applications Closed'
                    : isSubmitting
                      ? 'Submitting...'
                      : 'Track / Apply Now'}
                </button>
              </form>
            )}
          </section>
        </aside>
      </div>
    </main>
  )
}

export default JobDetailsPage