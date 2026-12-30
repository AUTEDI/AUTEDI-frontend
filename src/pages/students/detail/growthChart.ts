import type { GrowthArea, GrowthMonth } from '../../../types/student'

export const growthAreas = [
  { area: 'GRAMMAR_SPELLING', label: '문법 및 철자', color: 'var(--color-blue-600)' },
  { area: 'VOCABULARY_EXPRESSION', label: '어휘 및 표현', color: 'var(--color-blue-400)' },
  { area: 'SENTENCE_STRUCTURE', label: '문장 구성', color: 'var(--color-blue-800)' },
  { area: 'CONTENT_SUMMARY', label: '내용 및 요약', color: 'var(--color-blue-300)' },
  { area: 'GRAMMAR_MECHANICS', label: '문장 부호', color: 'var(--color-blue-500)' },
] as const satisfies readonly { area: GrowthArea; label: string; color: string }[]

export const monthlyErrorUnit = '100문장당 평균 오류 수'

export function formatGrowthRate(value: unknown) {
  return typeof value === 'number' ? value.toFixed(1) : ''
}

export const growthAxisDomain: [number, (max: number) => number] = [0, max => Math.max(6, Math.ceil(max))]

export function shiftGrowthMonth(month: string, offset: number): string {
  const [year, value] = month.split('-').map(Number)
  return new Date(Date.UTC(year, value - 1 + offset, 1)).toISOString().slice(0, 7)
}

export function monthLabel(month: string): string {
  const [year, value] = month.split('-').map(Number)
  return `${year}년 ${value}월`
}

export function growthTrend(first: GrowthMonth, last: GrowthMonth) {
  const areas = growthAreas.map(({ area }) => {
    const start = first.areas.find(item => item.area === area)?.errorsPer100Sentences
    const end = last.areas.find(item => item.area === area)?.errorsPer100Sentences
    return { start, end }
  })
  const comparable = areas.flatMap(({ start, end }) => start == null || end == null ? [] : [{ start, end }])
  const start = comparable.reduce((sum, item) => sum + item.start, 0)
  const end = comparable.reduce((sum, item) => sum + item.end, 0)
  return {
    comparable: comparable.length > 0,
    allAreas: !areas.some(item => (item.start == null) !== (item.end == null)),
    change: start === 0 ? null : Math.round(Math.abs(end - start) / start * 100) * Math.sign(end - start),
    direction: Math.sign(end - start),
  }
}
