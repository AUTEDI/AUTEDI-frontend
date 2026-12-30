import { useState } from 'react'
import { Link, useLocation } from 'react-router'
import { Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis, useActiveTooltipLabel, useXAxisScale, useYAxisScale } from 'recharts'
import nextIcon from '../../../assets/students/detail-next.svg'
import changeArrow from '../../../assets/students/growth-change-arrow.svg'
import tooltipTip from '../../../assets/students/growth-tooltip-tip.svg'
import ActionButton from '../../../components/common/ActionButton'
import Select from '../../../components/common/Select'
import { studentMonthlyGrowthQuery } from '../../../queries/queries'
import useApiQuery from '../../../queries/useApiQuery'
import type { GrowthArea } from '../../../types/student'
import { growthAreas, formatGrowthRate, growthAxisDomain, monthLabel, monthlyErrorUnit, shiftGrowthMonth } from './growthChart'

const monthSeries = [
  { key: 'base', fill: 'var(--icon-neutral-weak)', activeFill: 'var(--icon-neutral-subtle)' },
  { key: 'compare', fill: 'var(--icon-brand-strong)', activeFill: 'var(--color-blue-700)' },
] as const

type ComparisonPoint = {
  area: GrowthArea
  label: string
  base: number | null
  compare: number | null
  change: number | null
}

const monthOption = (month: string) => ({ value: month, label: monthLabel(month) })

function ComparisonTooltip({ points }: { points: ComparisonPoint[] }) {
  const label = useActiveTooltipLabel()
  const xScale = useXAxisScale()
  const yScale = useYAxisScale()
  const point = points.find(item => item.label === label)
  const change = point?.change ?? null
  const anchor = point?.compare ?? point?.base
  const x = point && xScale?.(point.label, { position: 'middle' })
  const y = anchor == null ? undefined : yScale?.(anchor)
  const tone = change === null || change === 0 ? 'text-text-neutral-muted' : change < 0 ? 'text-ds-green-700' : 'text-text-accent-red'

  return (
    <Tooltip
      cursor={false}
      offset={0}
      position={{ x, y: y === undefined ? undefined : Math.max(0, y - 64) }}
      isAnimationActive={false}
      allowEscapeViewBox={{ x: false, y: true }}
      content={({ active }) => active && point && (
        <div className="relative flex w-max -translate-x-1/2 flex-col items-center drop-shadow-[0_0_5px_#afb1b999]">
          <div className={`flex items-center whitespace-nowrap rounded-ds-full bg-background-neutral-default px-ds-12 py-ds-8 text-label3-semibold ${tone}`}>
            {change !== null && change !== 0 && (
              <span aria-hidden="true" className="flex size-ds-16 shrink-0 items-center justify-center">
                <span className={`h-[10.4375px] w-[11.75px] bg-current mask-center mask-no-repeat ${change < 0 ? 'rotate-90' : '-rotate-90'}`} style={{ maskImage: `url("${changeArrow}")` }} />
              </span>
            )}
            <span className="sr-only">{point.label} {change === null ? '' : change < 0 ? '감소 ' : change > 0 ? '증가 ' : '변화 '}</span>
            {change === null ? '비교 불가' : `${Math.abs(change)}%`}
          </div>
          <img src={tooltipTip} alt="" />
        </div>
      )}
    />
  )
}

export default function GrowthComparison({ studentId }: { studentId: string }) {
  const [selection, setSelection] = useState<{ base?: string; compare: string }>()
  const { state } = useLocation()
  const history = useApiQuery(studentMonthlyGrowthQuery(studentId, { months: 6 }))
  const months = [...(history.data?.months ?? [])].reverse()
  const monthValues = months.map(({ month }) => month)
  const earliestMonth = monthValues.at(-1)
  const defaultMonth = months.find(month => month.areas.some(area => area.errorsPer100Sentences !== null))?.month ?? months[0]?.month
  const compareMonth = selection && monthValues.includes(selection.compare) ? selection.compare : defaultMonth
  const baseOptions = (earliestMonth ? [...monthValues, shiftGrowthMonth(earliestMonth, -1)] : [])
    .filter(month => compareMonth && month < compareMonth)
    .map(monthOption)
  const baseMonth = baseOptions.find(option => option.value === selection?.base)?.value ?? baseOptions[0]?.value
  const hasRecords = months.some(month => month.completedWorksheetCount > 0 || month.areas.some(area => area.errorsPer100Sentences !== null))
  const compareEnabled = Boolean(hasRecords && baseMonth && compareMonth)
  const report = useApiQuery({
    ...studentMonthlyGrowthQuery(studentId, { baseMonth: baseMonth ?? '', compareMonth: compareMonth ?? '' }),
    enabled: compareEnabled,
  })
  const isLoading = history.isLoading || (compareEnabled && report.isLoading)
  const error = history.error ?? report.error
  const reload = history.error ? history.reload : report.reload
  const points: ComparisonPoint[] = growthAreas.flatMap(({ area, label }) => {
    const metric = report.data?.comparison.find(item => item.area === area)
    if (!metric || (area === 'GRAMMAR_MECHANICS' && metric.baseRate === null && metric.compareRate === null)) return []
    return [{
      area, label, base: metric.baseRate, compare: metric.compareRate,
      change: metric.status === 'AVAILABLE' ? metric.changePercent : null,
    }]
  })
  const hasValues = points.some(item => item.base !== null || item.compare !== null)
  const empty = !isLoading && !error && !hasRecords
  const partial = report.data?.months.filter(month => month.isPartialMonth).map(month => monthLabel(month.month)).join(', ')

  return (
    <section aria-label="월별 성장 비교" aria-busy={isLoading} className={`flex min-w-0 flex-col gap-ds-20 rounded-ds-large border border-border-neutral-weak bg-background-neutral-default p-ds-24 ${empty ? 'min-h-[527px]' : 'min-h-[507px]'}`}>
      <div className="flex items-center justify-between gap-ds-8">
        <h2 className="text-h3 text-text-neutral-default">PROGRESS TRACKER</h2>
        <Link to="?view=chart" state={state} className="flex shrink-0 items-center gap-ds-4 rounded-ds-small text-body2-medium text-text-neutral-subtle hover:text-text-neutral-muted focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-border-brand-focus">
          전체 보기<span aria-hidden="true" className="flex size-ds-16 shrink-0 items-center justify-center"><img src={nextIcon} alt="" className="-rotate-90" /></span>
        </Link>
      </div>
      {hasRecords && <>
        <div className="flex flex-wrap items-center gap-ds-8 sm:gap-x-ds-20">
          <span className="shrink-0 text-label2-semibold text-text-neutral-default">비교 기간</span>
          <div className="flex min-w-0 items-center gap-ds-8 sm:gap-ds-12">
            <Select label="기준 월" variant="comparison-month" value={baseMonth ?? ''} options={baseOptions} onValueChange={base => compareMonth && setSelection({ base, compare: compareMonth })} />
            <span className="text-label2-medium text-text-neutral-default">vs</span>
            <Select label="비교 월" variant="comparison-month-accent" value={compareMonth ?? ''} options={monthValues.map(monthOption)} onValueChange={compare => setSelection({ base: selection?.base, compare })} />
          </div>
        </div>
        <p className="text-caption text-text-neutral-muted">{monthlyErrorUnit}</p>
      </>}
      {isLoading ? (
        <p role="status" className="m-auto text-body2-medium text-text-neutral-subtle">성장 기록을 불러오는 중이에요.</p>
      ) : error ? (
        <div className="m-auto flex flex-col items-center gap-ds-12">
          <p role="alert" className="text-body2-regular text-text-accent-red">{error}</p>
          <ActionButton variant="secondary" onClick={reload}>다시 불러오기</ActionButton>
        </div>
      ) : !hasValues ? (
        <p role="status" className="m-auto text-center text-body2-medium text-text-neutral-subtle">{empty ? '아직 완료된 첨삭 기록이 없어요.' : '선택한 두 달에 집계할 수 있는 첨삭 기록이 없어요.'}</p>
      ) : (
        <div className="min-w-0 flex-1 overflow-x-auto">
          <div style={{ minWidth: points.length * 68 + 48 }}>
            <ResponsiveContainer width="100%" height={317}>
              <BarChart data={points} margin={{ top: 20, right: 0, bottom: 8, left: 0 }} barGap={8} barSize={18} accessibilityLayer>
                <CartesianGrid vertical={false} stroke="var(--border-neutral-weak)" />
                <XAxis dataKey="label" interval={0} axisLine={false} tickLine={false} height={41} tickMargin={20} tick={{ fontSize: 14, fontWeight: 500, fill: 'var(--text-neutral-muted)' }} />
                <YAxis domain={growthAxisDomain} tickCount={7} width={48} axisLine={false} tickLine={false} tickMargin={0} tick={{ textAnchor: 'start', x: 0, fontSize: 12, fontWeight: 500, fill: 'var(--text-neutral-subtle)' }} />
                <ComparisonTooltip points={points} />
                {monthSeries.map(({ key, fill, activeFill }) => (
                  <Bar key={key} dataKey={key} fill={fill} activeBar={{ fill: activeFill }} radius={[4, 4, 0, 0]} minPointSize={value => value === 0 ? 2 : 0} isAnimationActive={false}>
                    <LabelList dataKey={key} position="top" offset={8} formatter={formatGrowthRate} fill="var(--text-neutral-muted)" fontSize={12} fontWeight={500} />
                  </Bar>
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>
          <ul className="sr-only">
            {points.map(item => <li key={item.area}>{item.label}, 기준 월 {formatGrowthRate(item.base) || '데이터 없음'}, 비교 월 {formatGrowthRate(item.compare) || '데이터 없음'}, {item.change === null ? '비교 불가' : `증감률 ${item.change}%`}</li>)}
          </ul>
          {partial && <p className="sr-only">{partial}은 현재까지 완료된 첨삭을 집계했어요.</p>}
        </div>
      )}
    </section>
  )
}
