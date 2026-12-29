export interface RelatedSkillMatch {
  requiredSkill: string
  matchedViaSkill: string
  relationType: 'RELATED' | 'TRANSFERABLE' | string
  cluster: string
  confidence: number
}

export interface JobRecommendation {
  jobId: number
  jobTitle: string
  companyName: string
  matchScore: number
  ruleScore?: number
  semanticScore?: number
  matchingStrategy?: 'HYBRID' | 'DETERMINISTIC_ONLY' | string
  eligible: boolean
  matchedSkills: string[]
  relatedMatchedSkills?: RelatedSkillMatch[]
  missingSkills: string[]
  matchHighlights?: string[]
}
