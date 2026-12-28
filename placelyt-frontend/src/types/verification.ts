export type DocumentType =
  | 'PROFILE_PHOTO'
  | 'TENTH_MARKSHEET'
  | 'TWELFTH_MARKSHEET'
  | 'LATEST_TRANSCRIPT'
  | 'COLLEGE_ID_CARD'

export type DocumentVerificationStatus =
  | 'NOT_UPLOADED'
  | 'PENDING_REVIEW'
  | 'VERIFIED'
  | 'REJECTED'

export interface StudentDocument {
  id: number | null
  documentType: DocumentType
  displayName: string
  description: string
  allowedContentTypes: string[]
  status: DocumentVerificationStatus
  originalFilename: string | null
  contentType: string | null
  fileSizeBytes: number | null
  rejectionReason: string | null
  uploadedAt: string | null
  reviewedAt: string | null
  downloadUrl: string | null
}

export interface VerificationSummary {
  profileCompleteness: number
  documentsUploadedCount: number
  documentsVerifiedCount: number
  totalDocumentsCount: number
  overallAccountCompletion: number
  verifiedStudent: boolean
  documents: StudentDocument[]
}

export interface ApplicationResumeUpload {
  resumeUrl: string
  originalFilename: string
  fileSizeBytes: number
}
