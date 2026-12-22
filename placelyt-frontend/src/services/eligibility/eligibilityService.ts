import apiClient from '../api/apiClient'
import type { EligibilityResponse } from '../../types/eligibility'

export const checkEligibility = async (
  userId: number,
  jobId: number,
): Promise<EligibilityResponse> => {
  const response = await apiClient.get<EligibilityResponse>(
    `/api/eligibility/${userId}/${jobId}`,
  )

  return response.data
}
