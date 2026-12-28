import apiClient from '../api/apiClient'
import type {
  Skill,
  SkillNormalizationResponse,
  StudentSkillIntelligenceResponse,
} from '../../types/skill'

export const getAllSkills = async (): Promise<Skill[]> => {
  const response = await apiClient.get<Skill[]>('/api/skills')
  return response.data
}

export const normalizeSkill = async (
  name: string,
): Promise<SkillNormalizationResponse> => {
  const response = await apiClient.get<SkillNormalizationResponse>(
    '/api/skills/normalize',
    { params: { name } },
  )
  return response.data
}

export const getMySkillIntelligence =
  async (): Promise<StudentSkillIntelligenceResponse> => {
    const response = await apiClient.get<StudentSkillIntelligenceResponse>(
      '/api/skills/me/intelligence',
    )
    return response.data
  }
