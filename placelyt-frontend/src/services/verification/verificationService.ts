import apiClient from '../api/apiClient'
import type {
  ApplicationResumeUpload,
  DocumentType,
  StudentDocument,
  VerificationSummary,
} from '../../types/verification'

export async function getVerificationSummary(): Promise<VerificationSummary> {
  const response = await apiClient.get<VerificationSummary>('/api/documents/summary')
  return response.data
}

export async function uploadVerificationDocument(
  documentType: DocumentType,
  file: File,
): Promise<StudentDocument> {
  const formData = new FormData()
  formData.append('file', file)
  const response = await apiClient.post<StudentDocument>(
    `/api/documents/${documentType}`,
    formData,
    {
      headers: { 'Content-Type': 'multipart/form-data' },
    },
  )
  return response.data
}

export async function uploadApplicationResume(
  file: File,
): Promise<ApplicationResumeUpload> {
  const formData = new FormData()
  formData.append('file', file)
  const response = await apiClient.post<ApplicationResumeUpload>(
    '/api/documents/application-resume',
    formData,
    {
      headers: { 'Content-Type': 'multipart/form-data' },
    },
  )
  return response.data
}

export async function fetchApplicationResumeBlob(resumeUrl: string): Promise<Blob> {
  const response = await apiClient.get<Blob>(resumeUrl, {
    responseType: 'blob',
  })
  return response.data
}
