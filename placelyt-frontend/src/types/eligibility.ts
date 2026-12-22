export interface EligibilityResponse {
  userId: number
  jobId: number
  eligible: boolean
  cgpaEligible: boolean
  degreeEligible: boolean
  branchEligible: boolean
  graduationYearEligible: boolean
  skillsEligible: boolean
  missingSkills: string[]
  reasons: string[]
}
