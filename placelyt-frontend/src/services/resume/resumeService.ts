import apiClient from '../api/apiClient'
import type {
  ResumeAnalysisResponse,
  ResumeEnrichProfileResponse,
  ResumeJobFitResponse,
} from '../../types/resume'

export const analyzeResumePdf = async (
  file: File,
  jobId?: number | null,
): Promise<ResumeAnalysisResponse> => {
  const formData = new FormData()
  formData.append('file', file)
  if (jobId) {
    formData.append('jobId', String(jobId))
  }

  const response = await apiClient.post<ResumeAnalysisResponse>(
    '/api/resume/analyze',
    formData,
    {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 20000,
    },
  )
  return response.data
}

export const analyzeResumeText = async (
  resumeText: string,
  fileName = 'pasted-resume.txt',
  jobId?: number | null,
): Promise<ResumeAnalysisResponse> => {
  const response = await apiClient.post<ResumeAnalysisResponse>(
    '/api/resume/analyze-text',
    {
      resumeText,
      fileName,
      jobId: jobId ?? null,
    },
    { timeout: 20000 },
  )
  return response.data
}

export const compareResumeWithJob = async (
  resumeText: string,
  jobId: number,
): Promise<ResumeJobFitResponse> => {
  const response = await apiClient.post<ResumeJobFitResponse>(
    '/api/resume/compare',
    { resumeText, jobId },
    { timeout: 15000 },
  )
  return response.data
}

export const enrichProfileFromResume = async (
  skills: string[],
  defaultProficiency = 'INTERMEDIATE',
): Promise<ResumeEnrichProfileResponse> => {
  const response = await apiClient.post<ResumeEnrichProfileResponse>(
    '/api/resume/enrich-profile',
    { skills, defaultProficiency },
  )
  return response.data
}
