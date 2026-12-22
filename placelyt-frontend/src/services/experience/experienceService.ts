import apiClient from '../api/apiClient'
import type { Experience, ExperienceRequest } from '../../types/experience'

export const createExperience = async (
  userId: number,
  request: ExperienceRequest,
): Promise<Experience> => {
  const response = await apiClient.post<Experience>(
    `/api/experience/${userId}`,
    request,
  )

  return response.data
}

export const getExperiencesByUser = async (
  userId: number,
): Promise<Experience[]> => {
  const response = await apiClient.get<Experience[]>(
    `/api/experience/${userId}`,
  )

  return response.data
}

export const updateExperience = async (
  userId: number,
  experienceId: number,
  request: ExperienceRequest,
): Promise<Experience> => {
  const response = await apiClient.put<Experience>(
    `/api/experience/${userId}/${experienceId}`,
    request,
  )

  return response.data
}

export const deleteExperience = async (
  userId: number,
  experienceId: number,
): Promise<void> => {
  await apiClient.delete(`/api/experience/${userId}/${experienceId}`)
}
