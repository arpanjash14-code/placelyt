import apiClient from '../api/apiClient'
import type { AdvisorChatResponse, AdvisorChatTurn } from '../../types/advisor'

export const sendAdvisorMessage = async (
  message: string,
  history: AdvisorChatTurn[],
): Promise<AdvisorChatResponse> => {
  const response = await apiClient.post<AdvisorChatResponse>('/advisor/chat', {
    message,
    history,
  })
  return response.data
}

export const getAdvisorStarters = async (): Promise<string[]> => {
  const response = await apiClient.get<string[]>('/advisor/starters')
  return response.data
}
