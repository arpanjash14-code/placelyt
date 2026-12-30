export interface ResumeSectionSummary {
  detectedSections: string[]
  missingSections: string[]
  pageCount: number
  wordCount: number
  bulletCount: number
  quantifiedBulletCount: number
  hasEmail: boolean
  hasPhone: boolean
  hasGithub: boolean
  hasLinkedin: boolean
  hasPortfolio: boolean
  extractedCgpa: number | null
  extractedGraduationYear: number | null
}

export interface RelatedSkillMatchItem {
  requiredSkill: string
  matchedViaSkill: string
  relationType: string
  cluster: string
  confidence: number
}

export interface SkillClusterGroupItem {
  clusterName: string
  skills: string[]
}

export interface ResumeJobFitResponse {
  jobId: number
  jobTitle: string
  companyName: string
  overallFitScore: number
  keywordRuleScore: number
  semanticScore: number
  hygieneScore: number
  matchedSkills: string[]
  relatedMatchedSkills: RelatedSkillMatchItem[]
  missingSkills: string[]
  missingKeywords: string[]
  tailoredRecommendations: string[]
  analysisMode: string
}

export interface ResumeAnalysisResponse {
  fileName: string
  extractorName: string
  extractedTextPreview: string
  extractedText: string
  atsHygieneScore: number
  sections: ResumeSectionSummary
  extractedSkills: string[]
  skillClusters: SkillClusterGroupItem[]
  newSkillsForProfile: string[]
  alreadyInProfileSkills: string[]
  strengths: string[]
  improvements: string[]
  bulletRewrites: string[]
  jobComparison: ResumeJobFitResponse | null
  analysisMode: string
}

export interface ResumeEnrichProfileResponse {
  addedSkills: string[]
  skippedSkills: string[]
  totalProfileSkills: number
}
