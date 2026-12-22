export interface ReadinessAssessment {
  jobId: number
  jobTitle: string
  eligible: boolean
  readinessScore: number
  academicReadiness: number
  skillReadiness: number
  experienceReadiness: number
  profileCompleteness: number
  strengths: string[]
  gaps: string[]
}
