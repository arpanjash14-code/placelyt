import apiClient from '../api/apiClient'
import type { SavedJobResponse } from '../../types/savedJob'

export const getSavedJobs = async (): Promise<SavedJobResponse[]> => {
  const response = await apiClient.get<SavedJobResponse[]>('/api/saved-jobs')
  return response.data
}

export const saveJob = async (jobId: number): Promise<SavedJobResponse> => {
  const response = await apiClient.post<SavedJobResponse>(
    `/api/saved-jobs/${jobId}`,
  )
  return response.data
}

export const unsaveJob = async (jobId: number): Promise<void> => {
  await apiClient.delete(`/api/saved-jobs/${jobId}`)
}
