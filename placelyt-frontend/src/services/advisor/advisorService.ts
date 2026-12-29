import apiClient from '../api/apiClient'
import type { AdvisorChatResponse, AdvisorChatTurn } from '../../types/advisor'

export const sendAdvisorMessage = async (
  message: string,
  history: AdvisorChatTurn[],
): Promise<AdvisorChatResponse> => {
  const response = await apiClient.post<AdvisorChatResponse>(
    '/api/advisor/chat',
    {
      message,
      history,
    },
    { timeout: 20000 },
  )
  return response.data
}

export const getAdvisorStarters = async (): Promise<string[]> => {
  const response = await apiClient.get<string[]>('/api/advisor/starters')
  return response.data
}
