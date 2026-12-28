import apiClient from '../api/apiClient'
import type {
  Company,
  RecruiterApprovalStatus,
  RecruiterRegistrationRequest,
  RecruiterReview,
} from '../../types/recruiter'
import type {
  DocumentVerificationStatus,
  StudentDocument,
} from '../../types/verification'
import type { User } from '../../types/user'

export async function getCompanies(): Promise<Company[]> {
  const response = await apiClient.get<Company[]>('/api/companies')
  return response.data
}

export async function registerRecruiter(
  payload: RecruiterRegistrationRequest,
): Promise<User> {
  const response = await apiClient.post<User>('/api/recruiters/register', payload)
  return response.data
}

export async function verifyRecruiterEmail(
  token: string,
): Promise<{ message: string }> {
  const response = await apiClient.get<{ message: string }>(
    '/api/recruiters/verify-email',
    { params: { token } },
  )
  return response.data
}

export async function getPendingRecruiters(): Promise<RecruiterReview[]> {
  const response = await apiClient.get<RecruiterReview[]>(
    '/api/admin/recruiters/pending',
  )
  return response.data
}

export async function reviewRecruiter(
  recruiterId: number,
  status: RecruiterApprovalStatus,
): Promise<RecruiterReview> {
  const response = await apiClient.patch<RecruiterReview>(
    `/api/admin/recruiters/${recruiterId}/approval`,
    { status },
  )
  return response.data
}

export async function getPendingDocumentsForAdmin(): Promise<StudentDocument[]> {
  const response = await apiClient.get<StudentDocument[]>(
    '/api/documents/admin/pending',
  )
  return response.data
}

export async function reviewStudentDocument(
  documentId: number,
  status: DocumentVerificationStatus,
  rejectionReason?: string,
): Promise<StudentDocument> {
  const response = await apiClient.patch<StudentDocument>(
    `/api/documents/admin/${documentId}/review`,
    { status, rejectionReason },
  )
  return response.data
}
