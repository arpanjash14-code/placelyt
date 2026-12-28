export interface Skill {
  id: number
  name: string
  category?: string
}

export interface SkillNormalizationResponse {
  input: string
  canonicalName: string
  cluster: string
  aliases: string[]
  relatedSkills: string[]
  transferableSkills: string[]
}

export interface SkillClusterGroup {
  clusterName: string
  skills: string[]
}

export interface StudentSkillIntelligenceResponse {
  normalizedSkills: string[]
  clusters: SkillClusterGroup[]
  suggestedNextSkills: string[]
  transferableCapabilities: string[]
}
