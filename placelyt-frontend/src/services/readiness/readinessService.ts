import apiClient from '../api/apiClient'
import type { ReadinessAssessment } from '../../types/readiness'

export const getJobReadiness = async (
  userId: number,
  jobId: number,
): Promise<ReadinessAssessment> => {
  const response = await apiClient.get<ReadinessAssessment>(
    `/api/readiness/jobs/${userId}/${jobId}`,
  )

  return response.data
}
