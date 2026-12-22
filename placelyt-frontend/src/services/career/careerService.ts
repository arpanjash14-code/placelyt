import apiClient from '../api/apiClient'
import type {
  CareerAIResponse,
  CareerGuidance,
  CareerPath,
  CareerPathAlternative,
  SkillIntelligence,
} from '../../types/career'

export const getCareerPaths = async (
  userId: number,
): Promise<CareerPath[]> => {
  const response = await apiClient.get<CareerPath[]>(
    `/api/career-paths/${userId}`,
  )

  return response.data
}

export const getCareerPathAIExplanation = async (
  userId: number,
  careerPathId: number,
): Promise<CareerAIResponse> => {
  const response = await apiClient.get<CareerAIResponse>(
    `/api/career-paths/${userId}/${careerPathId}/ai`,
  )

  return response.data
}

export const getCareerPathAlternatives = async (
  userId: number,
  targetCareerPathId: number,
): Promise<CareerPathAlternative[]> => {
  const response = await apiClient.get<CareerPathAlternative[]>(
    `/api/career-paths/${userId}/${targetCareerPathId}/alternatives`,
  )

  return response.data
}

export const getCareerNextSteps = async (
  userId: number,
  careerPathId: number,
): Promise<string[]> => {
  const response = await apiClient.get<string[]>(
    `/api/career-paths/${userId}/${careerPathId}/next-steps`,
  )

  return response.data
}

export const getCareerGuidance = async (
  userId: number,
  targetCareerPathId: number,
): Promise<CareerGuidance> => {
  const response = await apiClient.get<CareerGuidance>(
    `/api/career-paths/${userId}/${targetCareerPathId}/guidance`,
  )

  return response.data
}

export const getSkillIntelligence = async (
  userId: number,
): Promise<SkillIntelligence> => {
  const response = await apiClient.get<SkillIntelligence>(
    `/api/career-paths/${userId}/skill-intelligence`,
  )

  return response.data
}
