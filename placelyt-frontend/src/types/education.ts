export interface EducationRequest {
  institution: string
  degree: string
  fieldOfStudy?: string
  startYear?: number
  endYear?: number
  cgpa?: number
}

export interface Education {
  id: number
  userId: number
  institution: string
  degree: string
  fieldOfStudy: string | null
  startYear: number | null
  endYear: number | null
  cgpa: number | null
}
