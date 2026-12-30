import { useState } from 'react'
import { Bar, BarChart, CartesianGrid, Curve, LabelList, ResponsiveContainer, XAxis, YAxis, ZIndexLayer, useXAxisScale, useYAxisScale } from 'recharts'
import chartBack from '../../../assets/students/chart-back.svg'
import infoIcon from '../../../assets/students/info.svg'
import ActionButton from '../../../components/common/ActionButton'
import { studentMonthlyGrowthQuery } from '../../../queries/queries'
import useApiQuery from '../../../queries/useApiQuery'
import type { GrowthArea, GrowthMonth } from '../../../types/student'
import { formatGrowthRate, growthAreas, growthAxisDomain, growthTrend, monthLabel, monthlyErrorUnit } from './growthChart'

const barSize = 14
const barGap = 8

function GrowthTrendLine({ months, area, offset }: { months: GrowthMonth[]; area: GrowthArea; offset: number }) {
  const xScale = useXAxisScale()
  const yScale = useYAxisScale()
  if (!xScale || !yScale) return null

  const points = months.map(({ month, areas }) => {
    const value = areas.find(item => item.area === area)?.errorsPer100Sentences
    const center = xScale(month, { position: 'middle' })
    return { x: center === undefined ? null : center + offset, y: value == null ? null : yScale(value) ?? null }
  })
  return (
    <ZIndexLayer zIndex={400}>
      <g aria-hidden="true" pointerEvents="none">
        <Curve points={points} fill="none" stroke="var(--icon-neutral-subtle)" strokeDasharray="4 4" />
        {points.map(({ x, y }, index) => x === null || y === null ? null : (
          <circle key={months[index].month} cx={x} cy={y} r={3} fill="var(--icon-neutral-subtle)" />
        ))}
      </g>
    </ZIndexLayer>
  )
}

function trendMessage(first: GrowthMonth, last: GrowthMonth) {
  const trend = growthTrend(first, last)
  if (!trend.comparable) return '첫 달과 마지막 달에 함께 집계된 영역이 없어요.'
  if (trend.direction === 0) return '첫 달과 마지막 달의 평균 오류 수가 같아요.'
  if (trend.change === null) return '첫 달의 평균 오류 수가 0이라 증감률을 계산할 수 없어요.'

  const sameYear = first.month.slice(0, 4) === last.month.slice(0, 4)
  const shortMonth = (month: string) => `${Number(month.slice(5))}월`
  const start = sameYear ? shortMonth(first.month) : monthLabel(first.month)
  const end = sameYear ? shortMonth(last.month) : monthLabel(last.month)
  const percentage = trend.change === 0 ? '1% 미만' : `${Math.abs(trend.change)}%`
  const subject = trend.allAreas ? '전체 오류 평균' : '비교 가능한 영역의 오류 평균'
  return `${start}보다 ${end}의 ${subject}이 ${percentage} ${trend.direction < 0 ? '낮아요.' : '높아요.'}`
}

export default function GrowthHistory({ studentId, onBack }: { studentId: string; onBack: () => void }) {
  const [activeArea, setActiveArea] = useState<GrowthArea | null>(null)
  const { data, error, isLoading, reload } = useApiQuery(studentMonthlyGrowthQuery(studentId, { months: 6 }))
  const months = data?.months ?? []
  const first = months[0]
  const last = months.at(-1)
  const hasValues = months.some(month => month.areas.some(item => item.errorsPer100Sentences !== null))
  const series = growthAreas.filter(({ area }) => area !== 'GRAMMAR_MECHANICS'
    || months.some(month => month.areas.some(item => item.area === area && item.errorsPer100Sentences !== null)))
  const selectedIndex = series.findIndex(({ area }) => area === activeArea)
  const selectedArea = series[selectedIndex]?.area ?? null
  const lineOffset = (selectedIndex - (series.length - 1) / 2) * (barSize + barGap)
  const points = months.map(({ month, areas }) => ({
    month,
    rates: Object.fromEntries(areas.map(item => [item.area, item.errorsPer100Sentences])),
  }))

  return (
    <section aria-label="월별 영역별 오류 변화" aria-busy={isLoading} className="flex min-h-[527px] min-w-0 flex-col gap-ds-20 rounded-ds-large border border-border-neutral-weak bg-background-neutral-default px-ds-24 py-ds-20 max-sm:px-ds-16">
      <div className="flex items-center gap-ds-16">
        <button type="button" aria-label="성장 리포트 요약으로 돌아가기" onClick={onBack} className="flex size-ds-24 shrink-0 cursor-pointer items-center justify-center rounded-ds-small hover:bg-background-neutral-weak focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-brand-focus">
          <img src={chartBack} alt="" />
        </button>
        <h2 className="text-h3 text-text-neutral-default">PROGRESS TRACKER · 최근 6개월 오류 변화</h2>
      </div>
      {isLoading ? (
        <p role="status" className="m-auto text-body2-medium text-text-neutral-subtle">성장 기록을 불러오는 중이에요.</p>
      ) : error ? (
        <div className="m-auto flex flex-col items-center gap-ds-12">
          <p role="alert" className="text-body2-regular text-text-accent-red">{error}</p>
          <ActionButton variant="secondary" onClick={reload}>다시 불러오기</ActionButton>
        </div>
      ) : !hasValues || !first || !last ? (
        <p role="status" className="m-auto text-center text-body2-medium text-text-neutral-subtle">
          {months.every(month => month.completedWorksheetCount === 0) ? '아직 완료된 첨삭 기록이 없어요.' : '선택한 기간에 집계할 수 있는 첨삭 기록이 없어요.'}
        </p>
      ) : (
        <>
          <div role="group" aria-label="오류 영역" className="flex flex-wrap items-center gap-ds-8">
            {[{ area: null, label: '전체', color: null }, ...series].map(({ area, label, color }) => {
              const selected = selectedArea === area
              return (
                <button
                  key={area ?? 'all'}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setActiveArea(area)}
                  className={`flex cursor-pointer items-center gap-ds-8 rounded-ds-full px-ds-12 py-ds-4 text-label3-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-brand-focus ${selected ? 'bg-background-neutral-secondary text-text-neutral-inverse' : 'border border-border-neutral-weak text-text-neutral-muted hover:bg-background-neutral-weak'}`}
                >
                  {color && <span aria-hidden="true" className="size-ds-12 rounded-ds-full" style={{ backgroundColor: color }} />}
                  {label}
                </button>
              )
            })}
          </div>
          <div className="min-w-0 overflow-x-auto" aria-label={monthlyErrorUnit}>
            <div style={{ minWidth: months.length * (series.length * (barSize + barGap) + 12) + 48 }}>
              <ResponsiveContainer width="100%" height={318}>
                <BarChart data={points} barGap={barGap} barSize={barSize} margin={{ top: 24, right: 0, bottom: 0, left: 0 }} accessibilityLayer>
                  <CartesianGrid vertical={false} stroke="var(--border-neutral-weak)" />
                  <XAxis dataKey="month" tickFormatter={monthLabel} axisLine={false} tickLine={false} interval={0} height={48} tickMargin={20} tick={{ fill: 'var(--text-neutral-muted)', fontSize: 14, fontWeight: 500 }} />
                  <YAxis domain={growthAxisDomain} tickCount={7} width={48} axisLine={false} tickLine={false} tickMargin={0} tick={{ textAnchor: 'start', x: 0, fontSize: 12, fontWeight: 500, fill: 'var(--text-neutral-subtle)' }} />
                  {series.map(item => {
                    const selected = selectedArea === null || item.area === selectedArea
                    const fill = item.area === 'CONTENT_SUMMARY' ? 'var(--color-blue-200)' : item.color
                    return (
                      <Bar key={item.area} dataKey={`rates.${item.area}`} name={item.label} fill={selected ? fill : 'var(--icon-neutral-weak)'} radius={[4, 4, 0, 0]} minPointSize={value => value === 0 ? 2 : 0} isAnimationActive={false}>
                        {selected && <LabelList dataKey={`rates.${item.area}`} position="top" offset={6} formatter={formatGrowthRate} fill="var(--text-neutral-muted)" fontSize={12} fontWeight={500} />}
                      </Bar>
                    )
                  })}
                  {selectedArea && <GrowthTrendLine months={months} area={selectedArea} offset={lineOffset} />}
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className="flex min-h-[52px] items-center gap-ds-12 rounded-ds-medium bg-background-neutral-weak px-ds-20 py-ds-12 text-label2-semibold text-text-neutral-subtle">
            <span aria-hidden="true" className="flex size-ds-16 shrink-0 items-center justify-center"><img src={infoIcon} alt="" /></span>
            <p>{trendMessage(first, last)}</p>
          </div>
          {last.isPartialMonth && <p className="sr-only">{monthLabel(last.month)}은 현재까지 완료된 첨삭을 집계했어요.</p>}
        </>
      )}
    </section>
  )
}
