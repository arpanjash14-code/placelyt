import apiClient from '../api/apiClient'
import type { StudentProfile } from '../../types/studentProfile'

export interface StudentProfileRequest {
  fullName: string
  college: string
  degree: string
  branch: string
  graduationYear: number
  cgpa: number
  location: string
}

export const getStudentProfile = async (
  userId: number,
): Promise<StudentProfile> => {
  const response = await apiClient.get<StudentProfile>(
    `/api/student-profile/${userId}`,
  )

  return response.data
}

export const createStudentProfile = async (
  userId: number,
  request: StudentProfileRequest,
): Promise<StudentProfile> => {
  const response = await apiClient.post<StudentProfile>(
    `/api/student-profile/${userId}`,
    request,
  )

  return response.data
}

export const updateStudentProfile = async (
  userId: number,
  request: StudentProfileRequest,
): Promise<StudentProfile> => {
  const response = await apiClient.put<StudentProfile>(
    `/api/student-profile/${userId}`,
    request,
  )

  return response.data
}
