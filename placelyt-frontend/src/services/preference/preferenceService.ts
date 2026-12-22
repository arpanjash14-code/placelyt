import apiClient from '../api/apiClient'
import type { Preference, PreferenceRequest } from '../../types/preference'

export const createPreference = async (
  userId: number,
  request: PreferenceRequest,
): Promise<Preference> => {
  const response = await apiClient.post<Preference>(
    `/api/preferences/${userId}`,
    request,
  )

  return response.data
}

export const getPreferenceByUser = async (
  userId: number,
): Promise<Preference> => {
  const response = await apiClient.get<Preference>(`/api/preferences/${userId}`)

  return response.data
}

export const updatePreference = async (
  userId: number,
  request: PreferenceRequest,
): Promise<Preference> => {
  const response = await apiClient.put<Preference>(
    `/api/preferences/${userId}`,
    request,
  )

  return response.data
}

export const deletePreference = async (userId: number): Promise<void> => {
  await apiClient.delete(`/api/preferences/${userId}`)
}
