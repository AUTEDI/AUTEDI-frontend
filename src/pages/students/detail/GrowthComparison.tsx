import { useState } from 'react'
import { Link } from 'react-router'
import { Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, XAxis, YAxis } from 'recharts'
import nextIcon from '../../../assets/students/detail-next.svg'
import ActionButton from '../../../components/common/ActionButton'
import Select from '../../../components/common/Select'
import { studentMonthlyGrowthQuery } from '../../../queries/queries'
import useApiQuery from '../../../queries/useApiQuery'
import { growthAreas, monthLabel, monthlyErrorUnit, shiftGrowthMonth } from './growthChart'

const monthSeries = [
  { key: 'previous', fill: 'var(--color-gray-300)', labelColor: 'var(--text-neutral-default)' },
  { key: 'current', fill: 'var(--action-primary)', labelColor: 'var(--text-brand-strong)' },
] as const

const averageLabel = (value: unknown) => typeof value === 'number' ? value.toFixed(1) : ''

function changeLabel(change: number | null) {
  if (change === null) return '—'
  if (change === 0) return '0%'
  return `${change < 0 ? '↓' : '↑'} ${Math.abs(change)}%`
}

export default function GrowthComparison({ studentId }: { studentId: string }) {
  const [selectedMonth, setSelectedMonth] = useState('')
  const history = useApiQuery(studentMonthlyGrowthQuery(studentId, { months: 6 }))
  const months = [...(history.data?.months ?? [])].reverse()
  const defaultMonth = months.find(month => month.areas.some(area => area.errorsPer100Sentences !== null))?.month ?? months[0]?.month
  const currentMonth = months.some(month => month.month === selectedMonth) ? selectedMonth : defaultMonth
  const previousMonth = currentMonth && shiftGrowthMonth(currentMonth, -1)
  const report = useApiQuery({
    ...studentMonthlyGrowthQuery(studentId, { baseMonth: previousMonth ?? '', compareMonth: currentMonth ?? '' }),
    enabled: Boolean(currentMonth),
  })
  const isLoading = history.isLoading || Boolean(currentMonth && report.isLoading)
  const error = history.error ?? report.error
  const reload = history.error ? history.reload : report.reload
  const comparison = growthAreas.flatMap(({ area, label }) => {
    const metric = report.data?.comparison.find(item => item.area === area)
    return metric ? [{
      area, label, previous: metric.baseRate, current: metric.compareRate,
      change: metric.status === 'AVAILABLE' ? metric.changePercent : null,
    }] : []
  })
  const partialMonth = report.data?.months.some(month => month.month === currentMonth && month.isPartialMonth)
  const hasValues = comparison.some(item => item.previous !== null || item.current !== null)

  return (
    <section aria-label="월별 성장 비교" aria-busy={isLoading} className="flex min-h-[507px] min-w-0 flex-col gap-ds-12 rounded-ds-large border border-border-neutral-weak bg-background-neutral-default p-ds-24">
      <div className="flex items-center justify-between gap-ds-8">
        <h2 className="text-h3 text-text-neutral-default">PROGRESS TRACKER</h2>
        <Link to="?view=chart" className="flex shrink-0 items-center gap-ds-4 rounded-ds-small text-body2-medium text-ds-gray-400 hover:text-ds-gray-500 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-border-brand-focus">
          전체 보기<span aria-hidden="true" className="relative size-ds-16 shrink-0"><span className="absolute top-[4.75px] left-[2.75px] h-[6.5px] w-[11.75px] -rotate-90 bg-current mask-center mask-no-repeat" style={{ maskImage: `url("${nextIcon}")` }} /></span>
        </Link>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-ds-8">
        <h3 className="text-label1-semibold text-text-neutral-default">지난달 vs 이번 달 영역별 평균 오류</h3>
        <Select label="종료 월" variant="filter" disabled={!months.length} value={currentMonth ?? ''} placeholder="종료 월" onValueChange={setSelectedMonth} options={months.map(({ month }) => ({ value: month, label: `종료 월: ${monthLabel(month)}` }))} />
      </div>
      {previousMonth && currentMonth && <>
      <div className="flex flex-wrap items-center gap-ds-8 text-label2-medium text-text-neutral-default">
        <span className="text-label2-semibold">비교 기간</span>
        <span className="rounded-ds-small bg-background-neutral-weak px-ds-12 py-ds-4">{monthLabel(previousMonth)}</span>
        <span>vs</span>
        <span className="rounded-ds-small bg-icon-brand-weak px-ds-12 py-ds-4 text-label2-semibold text-text-brand-strong">{monthLabel(currentMonth)}</span>
        <span>전월 대비</span>
      </div>
      <div className="flex flex-wrap gap-x-ds-24 gap-y-ds-4 text-label2-medium">
        <span className="flex items-center gap-ds-8 text-text-neutral-default"><span aria-hidden="true" className="size-ds-12 rounded-[4px] bg-ds-gray-300" />{Number(previousMonth.slice(5))}월 · 지난달</span>
        <span className="flex items-center gap-ds-8 text-text-brand-strong"><span aria-hidden="true" className="size-ds-12 rounded-[4px] bg-action-primary" />{Number(currentMonth.slice(5))}월 · 이번 달{partialMonth && ' (진행 중)'}</span>
      </div>
      </>}
      <p className="text-label2-medium text-text-neutral-default">{monthlyErrorUnit}</p>
      {isLoading ? (
        <p role="status" className="m-auto text-body2-regular text-text-neutral-subtle">성장 기록을 불러오는 중이에요.</p>
      ) : error ? (
        <div className="m-auto flex flex-col items-center gap-ds-12">
          <p role="alert" className="text-body2-regular text-text-accent-red">{error}</p>
          <ActionButton variant="secondary" onClick={reload}>다시 불러오기</ActionButton>
        </div>
      ) : !hasValues ? (
        <p role="status" className="m-auto text-center text-body2-regular text-text-neutral-subtle">{report.data?.months.every(month => month.completedWorksheetCount === 0) ? '아직 완료된 첨삭 기록이 없어요.' : '선택한 두 달에 집계할 수 있는 첨삭 기록이 없어요.'}</p>
      ) : (
        <div className="min-w-0 overflow-x-auto">
          <div style={{ minWidth: comparison.length * 88 + 36 }}>
            <ResponsiveContainer width="100%" height={310}>
              <BarChart data={comparison} margin={{ top: 20, right: 8, bottom: 0, left: 0 }} barGap={5} barCategoryGap="25%" accessibilityLayer>
                <CartesianGrid vertical={false} stroke="var(--border-neutral-weak)" />
                <XAxis dataKey="area" interval={0} axisLine={false} tickLine={false} height={58} tick={({ x, y, payload }) => {
                  const item = comparison.find(entry => entry.area === payload.value)
                  if (!item) return null
                  const color = item.change === null || item.change === 0 ? 'var(--text-neutral-muted)' : item.change < 0 ? 'var(--color-green-800)' : '#a6650d'
                  return <text x={x} y={y} textAnchor="middle" fontSize={12} fontWeight={600} fill="var(--text-neutral-default)">
                    <tspan x={x} dy={12}>{item.label}</tspan>
                    <tspan x={x} dy={22} fill={color}>{changeLabel(item.change)}</tspan>
                  </text>
                }} />
                <YAxis domain={[0, 'auto']} width={34} axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: 'var(--text-neutral-muted)' }} />
                {monthSeries.map(({ key, fill, labelColor }) => (
                  <Bar key={key} dataKey={key} fill={fill} maxBarSize={32} radius={[5, 5, 0, 0]} minPointSize={value => value === 0 ? 2 : 0} isAnimationActive={false}>
                    <LabelList dataKey={key} position="top" offset={6} formatter={averageLabel} fill={labelColor} fontSize={12} />
                  </Bar>
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>
          <ul className="sr-only">
            {comparison.map(item => <li key={item.area}>{item.label}, 지난달 {averageLabel(item.previous) || '데이터 없음'}, 이번 달 {averageLabel(item.current) || '데이터 없음'}, 전월 대비 {item.change === null ? '비교 불가' : changeLabel(item.change)}</li>)}
          </ul>
        </div>
      )}
    </section>
  )
}
