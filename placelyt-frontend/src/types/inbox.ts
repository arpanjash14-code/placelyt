export type InboxMessageType =
  | 'APPLICATION_SUBMITTED'
  | 'APPLICATION_STATUS_UPDATE'
  | 'RECRUITER_MESSAGE'
  | 'DOCUMENT_VERIFICATION'
  | 'PROFILE_NUDGE'
  | 'SYSTEM'

export interface InboxMessage {
  id: number
  senderName: string
  title: string
  body: string
  type: InboxMessageType
  relatedApplicationId: number | null
  relatedJobId: number | null
  read: boolean
  emailDelivered: boolean
  createdAt: string
}
