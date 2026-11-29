import type { GrowthArea } from './student'

export type StudentInsightStatus = 'EMPTY' | 'INSUFFICIENT_DATA' | 'NOT_GENERATED' | 'NO_FEEDBACK' | 'READY'
export type StudentInsightItem = {
  title: string
  description: string
  area: GrowthArea
  kind: 'ERROR_PATTERN' | 'IMPROVEMENT'
  evidenceIds: string[]
}
export type StudentCoachingPoint = { content: string; evidenceIds: string[] }
export type StudentInsightEvidence = {
  id: string
  worksheetId: number
  feedbackId: number
  source: string
  feedbackType: 'CORRECTION' | 'SUGGESTION'
  area: GrowthArea
  completedAt: string
  originalText: string
  content: string
  explanation: string
}
export type StudentInsights = {
  studentId: string
  status: StudentInsightStatus
  isStale: boolean
  reused: boolean
  candidateResultCount: number
  usedResultCount: number | null
  minimumResultCount: number
  analysisFrom: string
  analysisTo: string
  generatedAt: string
  insights: StudentInsightItem[]
  coachingPoints: StudentCoachingPoint[]
  evidence: StudentInsightEvidence[]
}
