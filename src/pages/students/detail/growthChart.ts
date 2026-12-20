import type { GrowthArea, GrowthPoint } from '../../../types/student'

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
