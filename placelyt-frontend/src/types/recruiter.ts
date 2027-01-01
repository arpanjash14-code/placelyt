import type { ApplicationMode } from './job'

export interface Company {
  id: number
  name: string
  industry: string | null
  website: string | null
  location: string | null
  description: string | null
  companySize: string | null
  foundedYear: number | null
}

export interface RecruiterRegistrationRequest {
  name: string
  email: string
  password: string
  companyId?: number
  requestedCompanyName?: string
  requestedCompanyWebsite?: string
  requestedCompanyLocation?: string
  requestedCompanyIndustry?: string
}

export type RecruiterApprovalStatus = 'PENDING' | 'APPROVED' | 'REJECTED'

export interface RecruiterReview {
  id: number
  name: string
  email: string
  companyId: number | null
  companyName: string | null
  emailVerified: boolean
  approvalStatus: RecruiterApprovalStatus
  emailVerifiedAt: string | null
  reviewedAt: string | null
}

export interface JobCreateRequest {
  title: string
  description: string
  employmentType: string
  workMode: string
  location: string
  minimumSalary?: number
  maximumSalary?: number
  minimumCgpa?: number
  requiredDegree?: string
  eligibleGraduationYear?: number
  eligibleBranches?: string[]
  requiredSkillIds?: number[]
  applicationDeadline?: string
  status?: string
  applicationMode: ApplicationMode
  externalApplyUrl?: string
  requireResume: boolean
  requireCoverLetter: boolean
  requirePortfolioUrl: boolean
}
