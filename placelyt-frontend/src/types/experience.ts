export interface ExperienceRequest {
  companyName: string
  jobTitle: string
  employmentType?: string
  startDate?: string
  endDate?: string | null
  currentlyWorking?: boolean
  description?: string
}

export interface Experience {
  id: number
  userId: number
  companyName: string
  jobTitle: string
  employmentType: string | null
  startDate: string | null
  endDate: string | null
  currentlyWorking: boolean | null
  description: string | null
}
