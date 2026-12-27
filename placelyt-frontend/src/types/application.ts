export type ApplicationStatus =
  | 'APPLIED'
  | 'UNDER_REVIEW'
  | 'SHORTLISTED'
  | 'INTERVIEW'
  | 'OFFERED'
  | 'REJECTED'
  | 'WITHDRAWN'

export interface ApplicationRequest {
  coverLetter?: string
  resumeUrl?: string
  portfolioUrl?: string
  notes?: string
}

export interface Application {
  id: number
  userId: number
  jobId: number
  companyName: string
  jobTitle: string
  appliedAt: string
  status: ApplicationStatus
  coverLetter: string | null
  resumeUrl: string | null
  portfolioUrl?: string | null
  notes: string | null
}
