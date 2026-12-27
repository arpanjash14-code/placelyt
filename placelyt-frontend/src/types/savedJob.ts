import type { Job } from './job'

export interface SavedJobResponse {
  id: number
  jobId: number
  savedAt: string
  job: Job
}
