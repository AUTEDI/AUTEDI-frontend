import type { GrowthArea, GrowthPoint } from '../../../types/student'

export const growthAreas = [
  { area: 'GRAMMAR_SPELLING', label: '문법 및 철자', color: 'var(--color-blue-600)' },
  { area: 'VOCABULARY_EXPRESSION', label: '어휘 및 표현', color: 'var(--color-blue-400)' },
  { area: 'SENTENCE_STRUCTURE', label: '문장 구성', color: 'var(--color-blue-800)' },
  { area: 'CONTENT_SUMMARY', label: '내용 및 요약', color: 'var(--color-blue-300)' },
  { area: 'GRAMMAR_MECHANICS', label: '문장 부호', color: 'var(--color-blue-500)' },
] as const satisfies readonly { area: GrowthArea; label: string; color: string }[]

export type GrowthChartPoint = {
  key: string
  date: string
  month?: string
  records: GrowthPoint[]
} & Record<GrowthArea, number | null>

const monthFormatter = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit' })

function monthKey(date: Date): string | null {
  if (Number.isNaN(date.getTime())) return null
  const parts = monthFormatter.formatToParts(date)
  return `${parts.find(part => part.type === 'year')!.value}-${parts.find(part => part.type === 'month')!.value}`
}

export function shiftGrowthMonth(month: string, offset: number): string {
  const [year, value] = month.split('-').map(Number)
  return new Date(Date.UTC(year, value - 1 + offset, 1)).toISOString().slice(0, 7)
}

export function growthMonthAverages(points: GrowthPoint[]) {
  const totals = new Map<string, Map<GrowthArea, { sum: number; count: number }>>()
  const unique = new Map(points.map(point => [point.worksheetId, point]))
  for (const point of unique.values()) {
    if (point.aggregationStatus !== 'AVAILABLE') continue
    const month = monthKey(new Date(point.completedAt))
    if (!month) continue
    for (const metric of point.areas) {
      if (metric.analysisStatus === 'NOT_ANALYZED' || metric.errorsPer100Words === null) continue
      const areas = totals.get(month) ?? new Map<GrowthArea, { sum: number; count: number }>()
      const total = areas.get(metric.area) ?? { sum: 0, count: 0 }
      areas.set(metric.area, { sum: total.sum + metric.errorsPer100Words, count: total.count + 1 })
      totals.set(month, areas)
    }
  }
  return new Map(Array.from(totals, ([month, areas]) => [month, new Map(
    Array.from(areas, ([area, { sum, count }]) => [area, sum / count]),
  )]))
}

export function growthComparisonMonths(averages: ReadonlyMap<string, unknown>, now = new Date()) {
  const currentMonth = monthKey(now)!
  const recordedMonths = [...averages.keys()].filter(month => month <= currentMonth).sort().reverse()
  const months = new Set([currentMonth, ...recordedMonths])
  for (const month of recordedMonths) {
    const next = shiftGrowthMonth(month, 1)
    if (next <= currentMonth) months.add(next)
  }
  return { options: [...months].sort().reverse(), defaultMonth: recordedMonths[0] ?? currentMonth }
}

export function growthChange(previous: number | null, current: number | null): number | null {
  if (previous === null || current === null) return null
  if (previous === 0) return current === 0 ? 0 : null
  return Math.round(((current - previous) / previous) * 100)
}

/** 이번 달을 포함한 6개 달. 빈 달이나 오류 수를 알 수 없는 달은 0 대신 null로 둔다. */
export function monthlyGrowthPoints(points: GrowthPoint[], areas: readonly GrowthArea[], now = new Date()): GrowthChartPoint[] {
  const [year, month] = monthKey(now)!.split('-').map(Number)
  const unique = [...new Map(points.map(point => [point.worksheetId, point])).values()]
  const grouped = new Map<string, GrowthPoint[]>()
  for (const point of unique) {
    const key = monthKey(new Date(point.completedAt))
    if (key) grouped.set(key, [...(grouped.get(key) ?? []), point])
  }
  return Array.from({ length: 6 }, (_, index) => {
    const start = new Date(Date.UTC(year, month - 6 + index, 1))
    const key = `${start.getUTCFullYear()}-${String(start.getUTCMonth() + 1).padStart(2, '0')}`
    const records = grouped.get(key) ?? []
    const values = Object.fromEntries(areas.map(area => {
      const counts = records.map(point => {
        const metric = point.areas.find(item => item.area === area)
        return point.aggregationStatus === 'AVAILABLE' && metric?.analysisStatus !== 'NOT_ANALYZED' ? metric?.errorCount ?? null : null
      })
      // 분모는 해당 월의 첨삭 건수이며, 100단어당 오류율의 평균을 사용하지 않는다.
      const average = counts.length && counts.every((count): count is number => count !== null)
        ? counts.reduce((sum, count) => sum + count, 0) / records.length : null
      return [area, average]
    })) as Record<GrowthArea, number | null>
    return { key: `month:${key}`, date: `${start.getUTCMonth() + 1}월`, month: key, records, ...values }
  })
}

export function monthLabel(month: string): string {
  const [year, value] = month.split('-').map(Number)
  return `${year}년 ${value}월`
}
