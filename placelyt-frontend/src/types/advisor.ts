export interface AdvisorChatTurn {
  role: 'user' | 'assistant'
  content: string
}

export interface AdvisorGroundedSource {
  entityType: 'JOB' | 'CAREER_PATH' | 'SKILL' | string
  entityId: number
  title: string
  subtitle: string
  relevanceScore: number
  route: string
}

export interface AdvisorRoadmapStage {
  stage: 'CURRENT' | 'NEXT' | 'THEN' | 'TARGET' | string
  title: string
  focus: string
  skills: string[]
}

export interface AdvisorChatResponse {
  answer: string
  responseMode: 'RAG_LLM' | 'RAG_DETERMINISTIC_FALLBACK' | string
  groundedSources: AdvisorGroundedSource[]
  roadmapStages: AdvisorRoadmapStage[]
  suggestedFollowUps: string[]
}
