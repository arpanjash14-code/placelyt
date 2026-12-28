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

export const deleteJob = async (jobId: number): Promise<void> => {
  await apiClient.delete(`/api/jobs/${jobId}`)
}
