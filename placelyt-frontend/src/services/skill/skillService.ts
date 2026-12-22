import apiClient from '../api/apiClient'
import type { Skill } from '../../types/skill'

export const getAllSkills = async (): Promise<Skill[]> => {
  const response = await apiClient.get<Skill[]>('/api/skills')

  return response.data
}
