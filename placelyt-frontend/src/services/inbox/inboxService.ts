import apiClient from '../api/apiClient'
import type { InboxMessage } from '../../types/inbox'

export const getInboxMessages = async (): Promise<InboxMessage[]> => {
  const response = await apiClient.get<InboxMessage[]>('/api/inbox')
  return response.data
}

export const getUnreadInboxCount = async (): Promise<number> => {
  const response = await apiClient.get<{ unreadCount: number }>(
    '/api/inbox/unread-count',
  )
  return response.data.unreadCount
}

export const markInboxMessageRead = async (
  messageId: number,
): Promise<InboxMessage> => {
  const response = await apiClient.patch<InboxMessage>(
    `/api/inbox/${messageId}/read`,
  )
  return response.data
}

export const markAllInboxRead = async (): Promise<void> => {
  await apiClient.patch('/api/inbox/read-all')
}
