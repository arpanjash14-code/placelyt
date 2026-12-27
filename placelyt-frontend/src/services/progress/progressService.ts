import apiClient from '../api/apiClient'
import type { ProgressSnapshot } from '../../types/progress'

export const getProgressHistory = async (): Promise<ProgressSnapshot[]> => {
  const response = await apiClient.get<ProgressSnapshot[]>(
    '/api/progress/history',
  )
  return response.data
}

export const captureProgressSnapshot = async (): Promise<ProgressSnapshot> => {
  const response = await apiClient.post<ProgressSnapshot>(
    '/api/progress/snapshot',
  )
  return response.data
}
