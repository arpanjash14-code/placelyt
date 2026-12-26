import apiClient from '../api/apiClient'
import type { User } from '../../types/user'

export interface UpdateUserRequest {
  name: string
}

export interface ChangePasswordRequest {
  currentPassword: string
  newPassword: string
}

export interface MessageResponse {
  message: string
}

export const getCurrentUser = async (): Promise<User> => {
  const response = await apiClient.get<User>('/api/users/me')

  return response.data
}

export const updateCurrentUser = async (
  request: UpdateUserRequest,
): Promise<User> => {
  const response = await apiClient.put<User>(
    '/api/users/me',
    request,
  )

  return response.data
}

export const changePassword = async (
  request: ChangePasswordRequest,
): Promise<MessageResponse> => {
  const response = await apiClient.put<MessageResponse>(
    '/api/users/me/password',
    request,
  )

  return response.data
}