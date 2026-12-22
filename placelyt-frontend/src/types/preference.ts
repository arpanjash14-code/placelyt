export interface PreferenceRequest {
  preferredRole?: string
  preferredLocation?: string
  employmentType?: string
  workMode?: string
  minimumSalary?: number
  maximumSalary?: number
  willingToRelocate?: boolean
}

export interface Preference {
  id: number
  userId: number
  preferredRole: string | null
  preferredLocation: string | null
  employmentType: string | null
  workMode: string | null
  minimumSalary: number | null
  maximumSalary: number | null
  willingToRelocate: boolean | null
}
