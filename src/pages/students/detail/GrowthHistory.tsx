import { useState } from 'react'
import { Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import chartBack from '../../../assets/students/chart-back.svg'
import ActionButton from '../../../components/common/ActionButton'
import { studentMonthlyGrowthQuery } from '../../../queries/queries'
import useApiQuery from '../../../queries/useApiQuery'
import type { GrowthMonth } from '../../../types/student'
import { growthAreas, growthTrend, monthLabel, monthlyErrorUnit } from './growthChart'

function GrowthTrendSummary({ first, last }: { first: GrowthMonth; last: GrowthMonth }) {
  const trend = growthTrend(first, last)
  const period = `${monthLabel(first.month)} → ${monthLabel(last.month)}`
  const changes = [
    trend.biggestDrop && `${trend.biggestDrop} 영역의 오류가 가장 많이 줄었어요.`,
    trend.biggestRise && `${trend.biggestRise} 영역의 오류가 가장 많이 늘었어요.`,
  ].filter(Boolean).join(' ')
  let summary = '첫 달과 마지막 달에 함께 집계된 영역이 없어요.'
  if (trend.comparable) {
    if (trend.direction === 0) summary = '비교 가능한 영역의 평균 오류율이 같아요.'
    else if (trend.change === null) summary = '첫 달 오류율이 0이라 증감률을 계산할 수 없어요.'
    else {
      const percentage = trend.change === 0 ? '1% 미만' : `${Math.abs(trend.change)}%`
      summary = `비교 가능한 영역의 평균 오류율이 ${percentage} ${trend.direction < 0 ? '낮아졌어요.' : '높아졌어요.'}`
    }
  }

  return <div className="flex items-start gap-ds-12 border-t border-border-neutral-weak pt-ds-24">
    <span aria-hidden="true" className={`flex size-ds-32 shrink-0 items-center justify-center rounded-ds-full text-body1-medium ${trend.comparable && trend.direction < 0 ? 'bg-background-accent-green-weak text-ds-green-800' : 'bg-background-neutral-weak text-text-neutral-muted'}`}>
      {trend.comparable && trend.direction !== 0 ? (trend.direction < 0 ? '↘' : '↗') : '–'}
    </span>
    <div className="flex flex-col gap-ds-8">
      <p className="text-label1-semibold text-text-neutral-default">{summary}</p>
      <p className="text-body2-regular text-text-neutral-muted">{period}{changes && ` · ${changes}`}</p>
    </div>
  </div>
}

export default function GrowthHistory({ studentId, onBack }: { studentId: string; onBack: () => void }) {
  const [period, setPeriod] = useState<3 | 6>(6)
  const { data, error, isLoading, reload } = useApiQuery(studentMonthlyGrowthQuery(studentId, { months: period }))
  const months = data?.months ?? []
  const first = months[0]
  const last = months.at(-1)
  const series = growthAreas.filter(({ area }) => months.some(month => month.areas.some(metric => metric.area === area)))
  const hasValues = months.some(month => month.areas.some(item => item.errorsPer100Sentences !== null))
  const points = months.map((month, index) => {
    const rates = Object.fromEntries(month.areas.map(metric => [metric.area, metric.errorsPer100Sentences]))
    return { month: month.month, rates, labels: index === 0 || index === months.length - 1 ? rates : undefined }
  })

  return <section aria-label="월별 영역별 오류 변화" aria-busy={isLoading} className="flex min-w-0 flex-col gap-ds-24">
    <div className="flex flex-wrap items-center gap-x-ds-24 gap-y-ds-12 rounded-ds-large bg-background-brand-weak px-ds-24 py-ds-16">
      <button type="button" aria-label="성장 리포트 요약으로 돌아가기" onClick={onBack} className="flex size-ds-32 shrink-0 cursor-pointer items-center justify-center rounded-ds-small focus-visible:outline-2 focus-visible:outline-border-brand-focus">
        <img src={chartBack} alt="" />
      </button>
      <div className="flex flex-col gap-ds-4">
        <span id="growth-period" className="text-label2-semibold text-text-neutral-default">기간</span>
        <div role="group" aria-labelledby="growth-period" className="flex gap-ds-4">
          {([3, 6] as const).map(months => (
            <button key={months} type="button" aria-pressed={period === months} onClick={() => setPeriod(months)} className={`cursor-pointer rounded-ds-small border px-ds-16 py-ds-4 text-label2-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-brand-focus ${period === months ? 'border-transparent bg-icon-brand-weak text-text-brand-strong' : 'border-border-neutral-default bg-background-neutral-default text-text-neutral-default'}`}>{months}개월</button>
          ))}
        </div>
      </div>
      <p className="text-body2-regular text-text-neutral-default">월별 오류율을 시간 순서대로 비교해요.</p>
      <span className="text-label2-medium text-text-neutral-default sm:ml-auto">{monthlyErrorUnit}</span>
    </div>
    <div className="flex min-h-[507px] min-w-0 flex-col gap-ds-24 rounded-ds-large border border-border-neutral-weak bg-background-neutral-default p-ds-32 max-sm:p-ds-16">
      <div className="flex flex-col gap-ds-8">
        <h2 className="text-h2 text-text-neutral-default">월별 영역별 오류 변화 · 최근 {period}개월</h2>
        <p className="text-body2-regular text-text-neutral-default">첨삭량이 달라도 비교할 수 있도록 각 달의 영역별 오류를 100문장당 수치로 환산했어요.</p>
      </div>
      {isLoading ? <p role="status" className="m-auto text-body2-regular text-text-neutral-subtle">성장 기록을 불러오는 중이에요.</p>
        : error ? <div className="m-auto flex flex-col items-center gap-ds-12">
          <p role="alert" className="text-body2-regular text-text-accent-red">{error}</p>
          <ActionButton variant="secondary" onClick={reload}>다시 불러오기</ActionButton>
        </div>
        : first && last && <>
          <div className="flex flex-wrap items-center justify-between gap-x-ds-24 gap-y-ds-12">
            <ul aria-label="그래프 범례" className="flex flex-wrap gap-x-ds-24 gap-y-ds-8">
              {series.map(item => <li key={item.area} className="flex items-center gap-ds-8 text-label2-medium text-text-neutral-default">
                <span aria-hidden="true" className="size-ds-12 rounded-ds-full" style={{ background: item.color }} />{item.label}
              </li>)}
            </ul>
            <p className="text-label2-medium text-text-neutral-default">완료 첨삭 <span className="ml-ds-8">{first.completedWorksheetCount}건 → {last.completedWorksheetCount}건</span></p>
          </div>
          {hasValues ? <>
            <div className="min-w-0 overflow-x-auto">
              <div style={{ minWidth: period === 6 ? 620 : 390 }}>
                <ResponsiveContainer width="100%" height={400} minWidth={0}>
                  <BarChart data={points} barGap={5} barCategoryGap="30%" margin={{ top: 24, right: 8, bottom: 0, left: 0 }} accessibilityLayer>
                    <CartesianGrid vertical={false} stroke="var(--border-neutral-weak)" />
                    <XAxis dataKey="month" axisLine={false} tickLine={false} interval={0} height={44} tick={({ x, y, payload }) => {
                      const month = String(payload.value)
                      return <text x={x} y={y} dy={16} textAnchor="middle" fontSize={14} fontWeight={month === last.month ? 600 : 500} fill={month === last.month ? 'var(--text-brand-strong)' : 'var(--text-neutral-default)'}>{Number(month.slice(5))}월</text>
                    }} />
                    <YAxis domain={[0, 'auto']} width={42} axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: 'var(--text-neutral-muted)' }} />
                    <Tooltip labelFormatter={label => typeof label === 'string' ? monthLabel(label) : ''} formatter={value => typeof value === 'number' ? value.toFixed(1) : ''} cursor={{ fill: 'var(--background-neutral-weak)' }} />
                    {series.map(item => (
                      <Bar key={item.area} dataKey={`rates.${item.area}`} name={item.label} fill={item.color} maxBarSize={30} radius={[5, 5, 0, 0]} minPointSize={value => value === 0 ? 2 : 0} isAnimationActive={false}>
                        <LabelList dataKey={`labels.${item.area}`} position="top" offset={6} formatter={value => typeof value === 'number' ? value.toFixed(1) : ''} fill={item.color} fontSize={13} fontWeight={600} />
                      </Bar>
                    ))}
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
            <GrowthTrendSummary first={first} last={last} />
            {last.isPartialMonth && <p className="text-caption text-text-neutral-muted">{monthLabel(last.month)}은 현재까지 완료된 첨삭을 집계했어요.</p>}
          </> : <p role="status" className="m-auto text-center text-body2-regular text-text-neutral-subtle">선택한 기간에 집계할 수 있는 첨삭 기록이 없어요.</p>}
        </>}
    </div>
  </section>
}
