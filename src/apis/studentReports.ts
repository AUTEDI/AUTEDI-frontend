import { ApiError, authHeader, request } from './client'
import type { GrowthArea, GrowthAreaPoint, GrowthDataStatus, GrowthPeriod, GrowthReport, MonthlyGrowthParams, MonthlyGrowthReport, StudentMemo, StudentPage, StudentWorksheet, StudentWorksheetSearch } from '../types/student'

const invalid = () => new ApiError('학생 상세 정보의 응답 형식을 확인할 수 없어요. 다시 불러와 주세요.')
function record(value: unknown): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw invalid()
  return value as Record<string, unknown>
}
function text(value: unknown): string {
  if (value === null || value === undefined) return ''
  if (typeof value !== 'string') throw invalid()
  return value
}
function count(value: unknown): number {
  if (!Number.isSafeInteger(value) || (value as number) < 0) throw invalid()
  return value as number
}
function identifier(value: unknown): string {
  if (count(value) === 0) throw invalid()
  return String(value)
}
function enumeration<T extends string>(value: unknown, options: readonly T[]): T {
  if (!options.includes(value as T)) throw invalid()
  return value as T
}
function array<T>(value: unknown, parse: (item: unknown) => T): T[] {
  if (!Array.isArray(value)) throw invalid()
  return value.map(parse)
}
function page<T>(value: unknown, parse: (item: unknown) => T): StudentPage<T> {
  const data = record(value)
  const page = count(data.page), size = count(data.size), totalPages = count(data.totalPages)
  if (size < 1) throw invalid()
  return { items: array(data.items, parse), total: count(data.total), page, size, totalPages, hasNext: typeof data.hasNext === 'boolean' ? data.hasNext : page + 1 < totalPages }
}
function memo(value: unknown): StudentMemo {
  const data = record(value)
  return { id: identifier(data.memoId), content: text(data.content), authorName: text(data.authorName), createdAt: text(data.createdAt), canDelete: data.canDelete === true }
}

export async function getStudentMemos(studentId: string, pageNumber: number, signal?: AbortSignal): Promise<StudentPage<StudentMemo>> {
  return page(await request({ method: 'get', url: `/api/v1/students/${studentId}/memos`, params: { page: pageNumber, size: 20 }, headers: authHeader(), signal }, '지도 메모를 불러오지 못했어요.'), memo)
}
export async function createStudentMemo(studentId: string, content: string): Promise<StudentMemo> {
  return memo(await request({ method: 'post', url: `/api/v1/students/${studentId}/memos`, data: { content: content.trim() }, headers: authHeader() }, '지도 메모를 저장하지 못했어요.'))
}
export async function deleteStudentMemo(studentId: string, memoId: string, signal?: AbortSignal): Promise<void> {
  await request(
    { method: 'delete', url: `/api/v1/students/${studentId}/memos/${memoId}`, headers: authHeader(), signal },
    '지도 메모를 삭제하지 못했어요. 다시 시도해 주세요.',
    { allowEmptyResponse: true },
  )
}
export async function getStudentWorksheets(studentId: string, params: StudentWorksheetSearch, signal?: AbortSignal): Promise<StudentPage<StudentWorksheet>> {
  return page(await request({ method: 'get', url: `/api/v1/students/${studentId}/worksheets`, params, headers: authHeader(), signal }, '첨삭 결과물을 불러오지 못했어요.'), value => {
    const data = record(value), teacher = data.teacher ? record(data.teacher) : null
    return {
      id: identifier(data.worksheetId), title: text(data.title), savedAt: text(data.savedAt),
      saveStatus: enumeration(data.saveStatus, ['UNSAVED', 'TEMP_SAVED', 'COMPLETED']),
      teacherId: teacher?.teacherId == null ? '' : identifier(teacher.teacherId), teacherName: text(teacher?.name),
      canView: data.canView === true, canResume: data.canResume === true,
    }
  })
}

const areas: readonly GrowthArea[] = ['GRAMMAR_SPELLING', 'GRAMMAR_MECHANICS', 'VOCABULARY_EXPRESSION', 'SENTENCE_STRUCTURE', 'CONTENT_SUMMARY']
const statuses: readonly GrowthDataStatus[] = ['EMPTY', 'INSUFFICIENT_DATA', 'AVAILABLE']
function areaPoint(value: unknown): GrowthAreaPoint {
  const data = record(value)
  const rate = data.errorsPer100Words
  if (rate != null && (typeof rate !== 'number' || !Number.isFinite(rate) || rate < 0)) throw invalid()
  return {
    area: enumeration(data.area, areas), analysisStatus: enumeration(data.analysisStatus, ['ANALYZED', 'PARTIAL', 'TEACHER_ONLY', 'NOT_ANALYZED']),
    errorCount: data.errorCount == null ? null : count(data.errorCount), errorsPer100Words: rate == null ? null : rate as number,
    representativeFeedback: data.representativeFeedback == null ? [] : array(data.representativeFeedback, item => {
      const feedback = record(item)
      return { originalText: text(feedback.originalText), content: text(feedback.content) }
    }),
  }
}
export async function getStudentGrowthReport(studentId: string, period: GrowthPeriod, area?: GrowthArea, signal?: AbortSignal): Promise<GrowthReport> {
  const data = record(await request({ method: 'get', url: `/api/v1/students/${studentId}/growth-report`, params: { period, ...(area ? { area } : {}) }, headers: authHeader(), signal }, '성장 리포트를 불러오지 못했어요.'))
  return {
    dataStatus: enumeration(data.dataStatus, statuses), minimumPointCount: count(data.minimumPointCount), comparablePointCount: count(data.comparablePointCount), from: text(data.from), to: text(data.to),
    points: array(data.points, item => {
      const point = record(item)
      return {
        worksheetId: Number(identifier(point.worksheetId)), title: text(point.title), completedAt: text(point.completedAt),
        aggregationStatus: enumeration(point.aggregationStatus, ['AVAILABLE', 'UNREADABLE_SNAPSHOT']), areas: array(point.areas, areaPoint),
      }
    }),
    series: array(data.series, item => {
      const series = record(item)
      return { area: enumeration(series.area, areas), dataStatus: enumeration(series.dataStatus, statuses), comparablePointCount: count(series.comparablePointCount) }
    }),
  }
}

function monthlyNumber(value: unknown, allowNegative = false): number | null {
  if (value === null) return null
  if (typeof value !== 'number' || !Number.isFinite(value) || (!allowNegative && value < 0)) throw invalid()
  return value
}

export async function getStudentMonthlyGrowthReport(studentId: string, params: MonthlyGrowthParams, signal?: AbortSignal): Promise<MonthlyGrowthReport> {
  const data = record(await request({ method: 'get', url: `/api/v1/students/${studentId}/growth-report`, params, headers: authHeader(), signal }, '월별 성장 리포트를 불러오지 못했어요.'))
  const months = array(data.months, value => {
    const month = record(value)
    if (typeof month.month !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(month.month) || typeof month.isPartialMonth !== 'boolean') throw invalid()
    return {
      month: month.month,
      isPartialMonth: month.isPartialMonth,
      completedWorksheetCount: count(month.completedWorksheetCount),
      areas: array(month.areas, value => {
        const area = record(value)
        return { area: enumeration(area.area, areas), errorsPer100Sentences: monthlyNumber(area.errorsPer100Sentences) }
      }),
    }
  })
  if ('months' in params ? months.length !== params.months : months.length !== 2 || months[0].month !== params.baseMonth || months[1].month !== params.compareMonth) throw invalid()
  return {
    months,
    comparison: array(data.comparison, value => {
      const item = record(value)
      return {
        area: enumeration(item.area, areas),
        baseRate: monthlyNumber(item.baseRate),
        compareRate: monthlyNumber(item.compareRate),
        changePercent: monthlyNumber(item.changePercent, true),
        status: enumeration(item.status, ['AVAILABLE', 'NO_DATA', 'ZERO_BASE'] as const),
      }
    }),
  }
}
