import apiClient from '../api/apiClient'
import type { Job } from '../../types/job'
import type { JobCreateRequest } from '../../types/recruiter'

export const getAllJobs = async (): Promise<Job[]> => {
  const response = await apiClient.get<Job[]>('/api/jobs')
  return response.data
}

export const getJobById = async (jobId: number): Promise<Job> => {
  const response = await apiClient.get<Job>(`/api/jobs/${jobId}`)
  return response.data
}

export const getJobsByCompany = async (companyId: number): Promise<Job[]> => {
  const response = await apiClient.get<Job[]>(`/api/jobs/company/${companyId}`)
  return response.data
}

export const searchJobs = async (keyword: string): Promise<Job[]> => {
  const response = await apiClient.get<Job[]>('/api/jobs/search', {
    params: { keyword },
  })
  return response.data
}

export const createJob = async (
  companyId: number,
  payload: JobCreateRequest,
): Promise<Job> => {
  const response = await apiClient.post<Job>(
    `/api/jobs/company/${companyId}`,
    payload,
  )
  return response.data
}

export interface ParsedJobSearchFilters {
  workMode: string | null
  employmentType: string | null
  location: string | null
  skills: string[]
  minSalary: number | null
  graduationYear: number | null
  roleKeywords: string[]
  parserMode: string
}

export interface NaturalLanguageJobSearchResponse {
  originalQuery: string
  parsedFilters: ParsedJobSearchFilters
  totalMatches: number
  relaxedMatch: boolean
  explanation: string
  results: Job[]
}

export const naturalSearchJobs = async (
  query: string,
  limit = 25,
): Promise<NaturalLanguageJobSearchResponse> => {
  const response = await apiClient.post<NaturalLanguageJobSearchResponse>(
    '/api/jobs/natural-search',
    { query, limit },
  )
  return response.data
}

export const updateJob = async (
  jobId: number,
  payload: JobCreateRequest,
): Promise<Job> => {
  const response = await apiClient.put<Job>(`/api/jobs/${jobId}`, payload)
  return response.data
}

export const deleteJob = async (jobId: number): Promise<void> => {
  await apiClient.delete(`/api/jobs/${jobId}`)
}
