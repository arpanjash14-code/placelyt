import { useEffect, useState, type ChangeEvent } from 'react'
import { Link } from 'react-router-dom'
import axios from 'axios'
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  FileUp,
  ShieldCheck,
  Sparkles,
  Upload,
  XCircle,
} from 'lucide-react'
import { VerifiedStudentBadge } from '../../components/common/VerifiedStudentBadge'
import {
  getVerificationSummary,
  uploadVerificationDocument,
} from '../../services/verification/verificationService'
import type {
  DocumentType,
  DocumentVerificationStatus,
  StudentDocument,
  VerificationSummary,
} from '../../types/verification'
import './VerificationPage.css'

const STATUS_META: Record<
  DocumentVerificationStatus,
  { label: string; className: string }
> = {
  NOT_UPLOADED: { label: 'Not Uploaded', className: 'status-neutral' },
  PENDING_REVIEW: { label: 'Pending Review', className: 'status-pending' },
  VERIFIED: { label: 'Verified', className: 'status-verified' },
  REJECTED: { label: 'Action Needed', className: 'status-rejected' },
}

const formatFileSize = (bytes: number | null): string => {
  if (!bytes) return ''
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

const toAcceptString = (types: string[]): string => types.join(',')

function VerificationPage() {
  const [summary, setSummary] = useState<VerificationSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [uploadingType, setUploadingType] = useState<DocumentType | null>(null)

  const loadSummary = async () => {
    try {
      setLoading(true)
      setError('')
      const data = await getVerificationSummary()
      setSummary(data)
    } catch {
      setError('Unable to load your verification status right now.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadSummary()
  }, [])

  const handleFileChange = async (
    docType: DocumentType,
    event: ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    setError('')
    setSuccess('')
    setUploadingType(docType)

    try {
      await uploadVerificationDocument(docType, file)
      const refreshed = await getVerificationSummary()
      setSummary(refreshed)
      setSuccess(`${file.name} uploaded and sent for verification.`)
      window.dispatchEvent(new CustomEvent('placelyt:verification-updated'))
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.data?.message) {
        setError(String(err.response.data.message))
      } else {
        setError('Upload failed. Check file type and keep files under 5 MB.')
      }
    } finally {
      setUploadingType(null)
    }
  }

  const renderStatusIcon = (status: DocumentVerificationStatus) => {
    if (status === 'VERIFIED') return <CheckCircle2 size={14} />
    if (status === 'PENDING_REVIEW') return <Clock size={14} />
    if (status === 'REJECTED') return <XCircle size={14} />
    return <FileUp size={14} />
  }

  if (loading) {
    return (
      <main className="verification-page">
        <div className="verification-state-card" aria-busy="true">
          <p>Loading your documents and verification progress...</p>
        </div>
      </main>
    )
  }

  return (
    <main className="verification-page">
      <header className="verification-header">
        <div>
          <p className="verification-eyebrow">Identity & Academic Trust</p>
          <div className="verification-title-row">
            <h1>Documents & Verification</h1>
            {summary?.verifiedStudent && <VerifiedStudentBadge />}
          </div>
          <p className="verification-subtitle">
            Complete your profile and verify these 5 academic documents to earn your{' '}
            <strong>Verified Student</strong> badge. Tailored resumes are uploaded per
            job when you apply.
          </p>
        </div>
      </header>

      {error && (
        <div className="verification-alert is-error" role="alert">
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="verification-alert is-success" role="status">
          <CheckCircle2 size={16} />
          <span>{success}</span>
        </div>
      )}

      {summary && (
        <>
          <section className="verification-summary-grid" aria-label="Completion overview">
            <article className="verification-summary-card">
              <span className="summary-label">Overall Completion</span>
              <strong className="summary-value">
                {summary.overallAccountCompletion}%
              </strong>
              <div className="verification-progress-track">
                <div
                  className="verification-progress-fill"
                  style={{ width: `${summary.overallAccountCompletion}%` }}
                />
              </div>
              <p className="summary-hint">
                {summary.verifiedStudent
                  ? 'All requirements verified — badge active.'
                  : 'Complete profile (50%) + 5 docs (50%).'}
              </p>
            </article>

            <article className="verification-summary-card">
              <span className="summary-label">Profile Details</span>
              <strong className="summary-value">{summary.profileCompleteness}%</strong>
              <p className="summary-hint">
                Powers AI recommendations, readiness scores & roadmaps.
              </p>
              <Link to="/profile" className="summary-link">
                <Sparkles size={14} />
                {summary.profileCompleteness === 100
                  ? 'Review Profile'
                  : 'Complete Profile'}
              </Link>
            </article>

            <article className="verification-summary-card">
              <span className="summary-label">Verified Documents</span>
              <strong className="summary-value">
                {summary.documentsVerifiedCount} / {summary.totalDocumentsCount}
              </strong>
              <p className="summary-hint">
                {summary.documentsUploadedCount} of {summary.totalDocumentsCount} uploaded
                so far.
              </p>
              <span className="summary-privacy-note">
                <ShieldCheck size={14} />
                UIDAI/DPDP compliant — no Aadhaar needed
              </span>
            </article>
          </section>

          <section className="verification-docs-grid" aria-label="Verification documents">
            {summary.documents.map((doc: StudentDocument) => {
              const meta = STATUS_META[doc.status]
              const isUploading = uploadingType === doc.documentType
              const inputId = `doc-upload-${doc.documentType}`

              return (
                <article key={doc.documentType} className="verification-doc-card">
                  <div className="doc-card-top">
                    <div>
                      <h2>{doc.displayName}</h2>
                      <p className="doc-description">{doc.description}</p>
                    </div>
                    <span className={`doc-status-pill ${meta.className}`}>
                      {renderStatusIcon(doc.status)}
                      {meta.label}
                    </span>
                  </div>

                  {doc.originalFilename && (
                    <div className="doc-file-meta">
                      <span className="doc-filename">{doc.originalFilename}</span>
                      {doc.fileSizeBytes && (
                        <span>{formatFileSize(doc.fileSizeBytes)}</span>
                      )}
                    </div>
                  )}

                  {doc.status === 'REJECTED' && doc.rejectionReason && (
                    <p className="doc-rejection-note">
                      Reason: {doc.rejectionReason}
                    </p>
                  )}

                  <div className="doc-card-actions">
                    <label
                      htmlFor={inputId}
                      className={`doc-upload-btn ${isUploading ? 'is-disabled' : ''}`}
                    >
                      <Upload size={15} />
                      {isUploading
                        ? 'Uploading...'
                        : doc.status === 'NOT_UPLOADED'
                          ? 'Upload File'
                          : 'Replace File'}
                    </label>
                    <input
                      id={inputId}
                      type="file"
                      accept={toAcceptString(doc.allowedContentTypes)}
                      onChange={(e) => void handleFileChange(doc.documentType, e)}
                      disabled={isUploading}
                      className="sr-only"
                    />
                    <span className="doc-formats">Max 5 MB</span>
                  </div>
                </article>
              )
            })}
          </section>
        </>
      )}
    </main>
  )
}

export default VerificationPage