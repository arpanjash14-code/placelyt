import apiClient from '../api/apiClient'
import type { Education, EducationRequest } from '../../types/education'

export const createEducation = async (
  userId: number,
  request: EducationRequest,
): Promise<Education> => {
  const response = await apiClient.post<Education>(
    `/api/education/${userId}`,
    request,
  )

  return response.data
}

export const getEducationByUser = async (
  userId: number,
): Promise<Education[]> => {
  const response = await apiClient.get<Education[]>(`/api/education/${userId}`)

  return response.data
}

export const updateEducation = async (
  userId: number,
  educationId: number,
  request: EducationRequest,
): Promise<Education> => {
  const response = await apiClient.put<Education>(
    `/api/education/${userId}/${educationId}`,
    request,
  )

  return response.data
}

export const deleteEducation = async (
  userId: number,
  educationId: number,
): Promise<void> => {
  await apiClient.delete(`/api/education/${userId}/${educationId}`)
}
