import apiClient from '../api/apiClient'
import type {
  ForgotPasswordRequest,
  LoginRequest,
  LoginResponse,
  MessageResponse,
  RegisterRequest,
  RegisterResponse,
  ResetPasswordRequest,
} from '../../types/auth'

export const login = async (
  credentials: LoginRequest,
): Promise<LoginResponse> => {
  const response = await apiClient.post<LoginResponse>(
    '/api/auth/login',
    credentials,
  )

  return response.data
}

export const loginDemo = async (): Promise<LoginResponse> => {
  const response = await apiClient.post<LoginResponse>('/api/auth/demo')
  return response.data
}

export const loginRecruiterDemo = async (): Promise<LoginResponse> => {
  const response = await apiClient.post<LoginResponse>(
    '/api/auth/demo/recruiter',
  )
  return response.data
}

export const register = async (
  userData: RegisterRequest,
): Promise<RegisterResponse> => {
  const response = await apiClient.post<RegisterResponse>(
    '/api/users',
    userData,
  )

  return response.data
}

export const forgotPassword = async (
  payload: ForgotPasswordRequest,
): Promise<MessageResponse> => {
  const response = await apiClient.post<MessageResponse>(
    '/api/auth/forgot-password',
    payload,
  )

  return response.data
}

export const resetPassword = async (
  payload: ResetPasswordRequest,
): Promise<MessageResponse> => {
  const response = await apiClient.post<MessageResponse>(
    '/api/auth/reset-password',
    payload,
  )

  return response.data
}

export const logout = (): void => {
  localStorage.removeItem('placelyt_token')
}