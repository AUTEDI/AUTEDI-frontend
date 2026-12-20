import { ApiError, authHeader, request } from './client'
import type { GrowthArea } from '../types/student'
import type { StudentInsights } from '../types/studentInsight'

const invalid = () => new ApiError('AI 인사이트의 응답 형식을 확인할 수 없어요. 다시 불러와 주세요.')
const areas: readonly GrowthArea[] = ['GRAMMAR_SPELLING', 'GRAMMAR_MECHANICS', 'VOCABULARY_EXPRESSION', 'SENTENCE_STRUCTURE', 'CONTENT_SUMMARY']
function record(value: unknown): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw invalid()
  return value as Record<string, unknown>
}
function text(value: unknown): string {
  if (value == null) return ''
  if (typeof value !== 'string') throw invalid()
  return value
}
function count(value: unknown): number {
  if (!Number.isSafeInteger(value) || (value as number) < 0) throw invalid()
  return value as number
}
function id(value: unknown): number {
  if (count(value) === 0) throw invalid()
  return value as number
}
function boolean(value: unknown): boolean {
  if (typeof value !== 'boolean') throw invalid()
  return value
}
function enumeration<T extends string>(value: unknown, choices: readonly T[]): T {
  if (!choices.includes(value as T)) throw invalid()
  return value as T
}
function array<T>(value: unknown, parse: (item: unknown) => T): T[] {
  if (value == null) return []
  if (!Array.isArray(value)) throw invalid()
  return value.map(parse)
}

function toStudentInsights(value: unknown, studentId: string): StudentInsights {
  const data = record(value)
  if (String(id(data.studentId)) !== studentId) throw invalid()
  return {
    studentId,
    status: enumeration(data.status, ['EMPTY', 'INSUFFICIENT_DATA', 'NOT_GENERATED', 'NO_FEEDBACK', 'READY']),
    isStale: boolean(data.isStale), reused: boolean(data.reused),
    candidateResultCount: count(data.candidateResultCount), usedResultCount: data.usedResultCount === null ? null : count(data.usedResultCount), minimumResultCount: count(data.minimumResultCount),
    analysisFrom: text(data.analysisFrom), analysisTo: text(data.analysisTo), generatedAt: text(data.generatedAt),
    insights: array(data.insights, value => {
      const item = record(value)
      return { title: text(item.title), description: text(item.description), area: enumeration(item.area, areas), kind: enumeration(item.kind, ['ERROR_PATTERN', 'IMPROVEMENT']), evidenceIds: array(item.evidenceIds, text) }
    }),
    coachingPoints: array(data.coachingPoints, value => {
      const point = record(value)
      return { content: text(point.content), evidenceIds: array(point.evidenceIds, text) }
    }),
    evidence: array(data.evidence, value => {
      const item = record(value)
      return {
        id: text(item.id), worksheetId: id(item.worksheetId), feedbackId: id(item.feedbackId), source: text(item.source),
        feedbackType: enumeration(item.feedbackType, ['CORRECTION', 'SUGGESTION']), area: enumeration(item.area, areas),
        completedAt: text(item.completedAt), originalText: text(item.originalText), content: text(item.content), explanation: text(item.explanation),
      }
    }),
  }
}

/** 저장된 결과 조회만 수행한다. 페이지 진입 시 생성 요청을 보내지 않는다. */
export async function getStudentInsights(studentId: string, signal?: AbortSignal): Promise<StudentInsights> {
  return toStudentInsights(await request({ method: 'get', url: `/api/v1/students/${studentId}/insights`, headers: authHeader(), signal }, 'AI 인사이트를 불러오지 못했어요.'), studentId)
}

/** 서버에서 동기 생성하므로 일반 조회보다 긴 제한 시간을 사용한다. 요청 본문은 없다. */
export async function generateStudentInsights(studentId: string, signal?: AbortSignal): Promise<StudentInsights> {
  return toStudentInsights(await request({ method: 'post', url: `/api/v1/students/${studentId}/insights/generations`, headers: authHeader(), signal, timeout: 120000 }, 'AI 인사이트를 생성하지 못했어요.'), studentId)
}
