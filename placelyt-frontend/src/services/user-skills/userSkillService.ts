import apiClient from '../api/apiClient'
import type { UserSkill } from '../../types/userSkill'

export interface UserSkillRequest {
  proficiency: string
  yearsOfExperience: number
}

export const getUserSkills = async (
  userId: number,
): Promise<UserSkill[]> => {
  const response = await apiClient.get<UserSkill[]>(
    `/api/user-skills/${userId}`,
  )

  return response.data
}

export const addUserSkill = async (
  userId: number,
  skillId: number,
  request: UserSkillRequest,
): Promise<UserSkill> => {
  const response = await apiClient.post<UserSkill>(
    `/api/user-skills/${userId}/${skillId}`,
    request,
  )

  return response.data
}

export const removeUserSkill = async (
  userId: number,
  userSkillId: number,
): Promise<void> => {
  await apiClient.delete(`/api/user-skills/${userId}/${userSkillId}`)
}
