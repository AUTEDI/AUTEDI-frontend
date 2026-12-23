import type { GrowthArea, GrowthMonth } from '../../../types/student'

export const growthAreas = [
  { area: 'GRAMMAR_SPELLING', label: '문법 및 철자', color: 'var(--color-blue-600)' },
  { area: 'VOCABULARY_EXPRESSION', label: '어휘 및 표현', color: 'var(--color-blue-400)' },
  { area: 'SENTENCE_STRUCTURE', label: '문장 구성', color: 'var(--color-blue-800)' },
  { area: 'CONTENT_SUMMARY', label: '내용 및 요약', color: 'var(--color-blue-300)' },
  { area: 'GRAMMAR_MECHANICS', label: '문장 부호', color: 'var(--color-blue-500)' },
] as const satisfies readonly { area: GrowthArea; label: string; color: string }[]

export const monthlyErrorUnit = '100문장당 오류 수'

export function shiftGrowthMonth(month: string, offset: number): string {
  const [year, value] = month.split('-').map(Number)
  return new Date(Date.UTC(year, value - 1 + offset, 1)).toISOString().slice(0, 7)
}

export function monthLabel(month: string): string {
  const [year, value] = month.split('-').map(Number)
  return `${year}년 ${value}월`
}

export function growthTrend(first: GrowthMonth, last: GrowthMonth) {
  const comparable = growthAreas.flatMap(({ area, label }) => {
    const start = first.areas.find(item => item.area === area)?.errorsPer100Sentences
    const end = last.areas.find(item => item.area === area)?.errorsPer100Sentences
    return start == null || end == null ? [] : [{ label, start, end, difference: end - start }]
  })
  const start = comparable.reduce((sum, item) => sum + item.start, 0)
  const end = comparable.reduce((sum, item) => sum + item.end, 0)
  const changes = [...comparable].sort((a, b) => a.difference - b.difference)
  const biggestDrop = changes[0]
  const biggestRise = changes.at(-1)
  return {
    comparable: comparable.length > 0,
    change: start === 0 ? null : Math.round(Math.abs(end - start) / start * 100) * Math.sign(end - start),
    direction: Math.sign(end - start),
    biggestDrop: biggestDrop?.difference < 0 ? biggestDrop.label : undefined,
    biggestRise: biggestRise && biggestRise.difference > 0 ? biggestRise.label : undefined,
  }
}
