import { useCallback, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, ZIndexLayer } from 'recharts'
import { getStudentGrowthReport } from '../../../apis/studentReports'
import chartBack from '../../../assets/students/chart-back.svg'
import infoIcon from '../../../assets/students/info.svg'
import nextIcon from '../../../assets/students/detail-next.svg'
import ActionButton from '../../../components/common/ActionButton'
import Select from '../../../components/common/Select'
import type { GrowthArea, GrowthPeriod, GrowthPoint } from '../../../types/student'
import { useStudentDetail } from './studentDetailContext'
import useStudentRequest from './useStudentRequest'
import { monthLabel, monthlyGrowthPoints, type GrowthChartPoint } from './growthChart'
import StudentInsights from './StudentInsights'

const series = [
  { area: 'GRAMMAR_SPELLING', label: '문법 및 철자', color: 'var(--color-blue-600)' },
  { area: 'VOCABULARY_EXPRESSION', label: '어휘 및 표현', color: 'var(--color-blue-400)' },
  { area: 'SENTENCE_STRUCTURE', label: '문장 구성', color: 'var(--color-blue-800)' },
  { area: 'CONTENT_SUMMARY', label: '내용 및 요약', color: 'var(--color-blue-300)' },
  { area: 'GRAMMAR_MECHANICS', label: '문장 부호', color: 'var(--color-blue-500)' },
] as const satisfies readonly { area: GrowthArea; label: string; color: string }[]
const periodOptions = [{ value: '1M', label: '최근 1개월' }, { value: '3M', label: '최근 3개월' }, { value: '6M', label: '최근 6개월' }, { value: 'ALL', label: '전체 기간' }]
const dateLabel = (date: string) => {
  const parsed = new Date(date)
  return Number.isNaN(parsed.getTime()) ? '날짜 없음' : new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric' }).format(parsed)
}
function chartPoint(point: GrowthPoint): GrowthChartPoint {
  return {
    key: `worksheet:${point.worksheetId}`, records: [point], date: dateLabel(point.completedAt),
    ...Object.fromEntries(series.map(({ area }) => {
      const metric = point.areas.find(item => item.area === area)
      return [area, point.aggregationStatus === 'AVAILABLE' && metric && metric.analysisStatus !== 'NOT_ANALYZED' ? metric.errorsPer100Words : null]
    })) as Record<GrowthArea, number | null>,
  }
}
function GrowthCursor({ points, width = 0, height = 0, top = 0, left = 0, count }: { points?: { x: number; y: number }[]; width?: number; height?: number; top?: number; left?: number; count: number }) {
  if (!points?.[0]) return null
  const bandWidth = width / Math.max(count, 1)
  return <ZIndexLayer zIndex={-200}><rect x={Math.max(left, Math.min(left + width - bandWidth, points[0].x - bandWidth / 2))} y={top - 36} width={bandWidth} height={height + 44} rx={16} fill="var(--background-neutral-weak)" stroke="none" pointerEvents="none" /></ZIndexLayer>
}

export default function StudentGrowthPage() {
  const { student } = useStudentDetail()
  const [searchParams, setSearchParams] = useSearchParams()
  const expanded = searchParams.get('view') === 'chart'
  const [period, setPeriod] = useState<GrowthPeriod>('3M')
  // 빈 배열은 '전체'. API의 단일 영역 필터 대신 전체 응답을 받아 화면에서 복수 선택한다.
  const [selectedAreas, setSelectedAreas] = useState<GrowthArea[]>([])
  const [hovered, setHovered] = useState<number | null>(null)
  const load = useCallback((signal: AbortSignal) => getStudentGrowthReport(student.id, period, undefined, signal), [student.id, period])
  const { data: report, error, isLoading, isRefreshing, reload } = useStudentRequest(student.id, period, load)
  const ordered = [...(report?.points ?? [])].sort((a, b) => a.completedAt.localeCompare(b.completedAt))
  const monthly = expanded && period === '6M'
  const points = monthly ? monthlyGrowthPoints(ordered, series.map(item => item.area)) : (expanded ? ordered : ordered.slice(-5)).map(chartPoint)
  const choices = series.filter(item => item.area !== 'GRAMMAR_MECHANICS' || report?.series.some(status => status.area === item.area))
  const activeAreas = selectedAreas.filter(area => choices.some(item => item.area === area))
  const visible = choices.filter(item => activeAreas.length === 0 || activeAreas.includes(item.area))
  const hasValues = points.some(point => visible.some(item => point[item.area] !== null))
  const hoveredPoint = hovered === null || isRefreshing ? undefined : points[hovered]
  const hoveredFeedback = hoveredPoint?.records.flatMap(record => record.areas).filter(point => visible.some(item => item.area === point.area)).flatMap(point => point.representativeFeedback).find(feedback => feedback.content)?.content
  function toggleArea(area: GrowthArea) {
    setSelectedAreas(current => {
      const next = current.includes(area) ? current.filter(value => value !== area) : [...current, area]
      return choices.every(item => next.includes(item.area)) ? [] : next
    })
    setHovered(null)
  }
  const hint = monthly ? '월별 영역 오류 수 합계를 그달 첨삭 건수로 나눈 값이에요. 첨삭이 없거나 오류 수를 알 수 없는 달은 표시하지 않아요.' : report?.dataStatus === 'INSUFFICIENT_DATA' ? `추이를 비교하려면 최소 ${report.minimumPointCount}개의 비교 가능한 첨삭 기록이 필요해요.` : '그래프에 마우스를 올리면 해당 기록의 피드백을 확인할 수 있어요.'
  const chart = <section aria-label="성장 그래프" aria-busy={isLoading || isRefreshing} onMouseLeave={() => setHovered(null)} className={`flex ${expanded ? 'min-h-[507px]' : 'h-[507px]'} min-w-0 flex-col gap-ds-20 rounded-ds-large border border-border-neutral-weak bg-background-neutral-default p-ds-24`}>
    <div className="flex items-center justify-between gap-ds-12">
      {expanded ? <div className="flex min-w-0 items-center gap-ds-16"><button type="button" aria-label="성장 리포트 요약으로 돌아가기" onClick={() => { setSearchParams({}); setSelectedAreas([]); setPeriod('3M'); setHovered(null) }} className="shrink-0 cursor-pointer rounded-ds-small focus-visible:outline-2 focus-visible:outline-border-brand-focus"><img src={chartBack} alt="" /></button><h2 className="text-h3 text-text-neutral-default">PROGRESS TRACKER·영역별 오류 감소 추이</h2></div>
        : <><h2 className="text-h3 text-text-neutral-default">PROGRESS TRACKER</h2><Link to="?view=chart" className="flex shrink-0 items-center gap-ds-4 rounded-[4px] text-body2-medium text-ds-gray-400 hover:text-ds-gray-500 focus-visible:text-ds-gray-500 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-border-brand-focus">전체 보기<span aria-hidden="true" className="relative size-ds-16 shrink-0"><span className="absolute top-[4.75px] left-[2.75px] h-[6.5px] w-[11.75px] -rotate-90 bg-current mask-center mask-no-repeat" style={{ maskImage: `url("${nextIcon}")` }} /></span></Link></>}
    </div>
    {expanded && <div className="flex flex-wrap items-center justify-between gap-ds-16">
      <div role="group" aria-label="그래프 영역 필터" className="flex flex-wrap gap-ds-8">
        <button type="button" aria-pressed={activeAreas.length === 0} onClick={() => { setSelectedAreas([]); setHovered(null) }} className={`cursor-pointer rounded-ds-full px-ds-12 py-ds-4 text-label3-medium focus-visible:outline-2 focus-visible:outline-border-brand-focus ${activeAreas.length === 0 ? 'bg-background-neutral-secondary text-text-neutral-inverse' : 'bg-background-neutral-weak text-ds-gray-500 hover:bg-background-neutral-subtle'}`}>전체</button>
        {choices.map(item => <button key={item.area} type="button" aria-pressed={selectedAreas.includes(item.area)} onClick={() => toggleArea(item.area)} className={`flex cursor-pointer items-center gap-ds-8 rounded-ds-full px-ds-12 py-ds-4 text-label3-medium focus-visible:outline-2 focus-visible:outline-border-brand-focus ${selectedAreas.includes(item.area) ? 'bg-background-neutral-secondary text-text-neutral-inverse' : 'bg-background-neutral-weak text-ds-gray-500 hover:bg-background-neutral-subtle'}`}><span aria-hidden="true" className="size-ds-12 rounded-ds-full" style={{ background: item.color }} />{item.label}</button>)}
      </div>
      <Select label="성장 그래프 기간" variant="filter" options={periodOptions} value={period} onValueChange={value => { setPeriod(value as GrowthPeriod); setHovered(null) }} />
    </div>}
    <div className="flex min-h-0 flex-1 flex-col">
      <p className="mb-ds-4 text-label3-medium text-text-neutral-muted">{monthly ? '첨삭 1건당 평균 오류 수' : '100단어당 오류 수'}</p>
      {isLoading || isRefreshing ? <div role="status" className="flex flex-1 items-center justify-center text-body2-regular text-text-neutral-subtle">성장 기록을 불러오는 중이에요.</div>
        : error ? <div className="flex flex-1 flex-col items-center justify-center gap-ds-12"><p role="alert" className="text-body2-regular text-text-accent-red">{error}</p><ActionButton variant="secondary" onClick={reload}>다시 불러오기</ActionButton></div>
        : !hasValues ? <p role="status" className="flex flex-1 items-center justify-center text-center text-body2-regular text-text-neutral-subtle">{report?.dataStatus === 'EMPTY' ? '아직 완료된 첨삭 기록이 없어요.' : '선택한 조건에 비교 가능한 성장 기록이 없어요.'}</p>
        : <div className="min-h-0 flex-1 overflow-x-auto"><div style={{ height: expanded ? 255 : 280, minWidth: expanded ? Math.max(600, points.length * 120) : 0 }}>
          <ResponsiveContainer width="100%" height={expanded ? 255 : 280} minWidth={0}>
            <LineChart data={points} margin={{ top: 8, right: 16, bottom: 8, left: 0 }} accessibilityLayer onMouseMove={state => setHovered(state.activeTooltipIndex != null ? Number(state.activeTooltipIndex) : null)} onClick={state => {
              if (!expanded && !isRefreshing && state.activeTooltipIndex != null) setSearchParams({ view: 'chart' })
            }}>
              <CartesianGrid vertical={false} stroke="var(--border-neutral-weak)" />
              {/* 같은 날짜의 여러 첨삭도 별도 좌표를 갖도록 고유 키를 축에 쓰고 날짜는 표시만 한다. */}
              <XAxis dataKey="key" scale="band" orientation="top" axisLine={false} tickLine={false} tick={({ x, y, payload }) => <text x={x} y={y} dy={-4} textAnchor="middle" fill={hovered !== null && points[hovered]?.key === payload.value ? 'var(--text-brand-strong)' : 'var(--color-gray-500)'} fontSize={14} fontWeight={500}>{points.find(point => point.key === payload.value)?.date}</text>} height={36} />
              <YAxis domain={[0, 'auto']} axisLine={false} tickLine={false} width={42} tickCount={7} interval={0} tick={{ fill: 'var(--text-neutral-muted)', fontSize: 12 }} tickFormatter={value => Number(value).toLocaleString('ko-KR', { maximumFractionDigits: 1 })} />
              <Tooltip filterNull={false} content={() => null} cursor={<GrowthCursor count={points.length} />} />
              {visible.map(item => <Line key={item.area} name={item.label} dataKey={item.area} stroke={item.color} strokeWidth={1.5} type="linear" dot={{ r: 3, fill: item.color, strokeWidth: 0 }} activeDot={({ cx, cy }) => <g pointerEvents="none"><circle cx={cx} cy={cy} r={6} fill={item.color} fillOpacity={0.3} /><circle cx={cx} cy={cy} r={3} fill={item.color} /></g>} connectNulls={false} isAnimationActive={false} />)}
            </LineChart>
          </ResponsiveContainer>
        </div></div>}
    </div>
    {!expanded && <div aria-label="그래프 범례" className="flex flex-wrap justify-end gap-x-ds-16 gap-y-ds-4">{visible.map(item => <span key={item.area} className="flex items-center gap-ds-8 text-label3-semibold text-text-neutral-subtle"><span aria-hidden="true" className="size-[10px] rounded-ds-full" style={{ background: item.color }} />{item.label}</span>)}</div>}
    {hoveredPoint ? <div className="flex min-h-[52px] items-center gap-ds-12 rounded-ds-medium bg-background-neutral-weak px-ds-20 py-ds-12 text-left"><span className="max-w-[40%] truncate text-label2-medium text-text-neutral-default">{hoveredPoint.month ? `${monthLabel(hoveredPoint.month)} · 첨삭 ${hoveredPoint.records.length}건` : hoveredPoint.records[0]?.title}</span><span className="min-w-0 truncate text-label3-medium text-ds-gray-500">{hoveredFeedback || '이 기록에는 선택한 영역의 피드백이 없어요.'}</span></div>
      : <div className="flex min-h-[52px] items-center gap-ds-4 rounded-ds-medium bg-background-neutral-weak px-ds-20 py-ds-12 text-label3-medium text-text-neutral-muted"><span aria-hidden="true" className="flex size-ds-16 shrink-0 items-center justify-center"><img src={infoIcon} alt="" /></span><p>{hint}</p></div>}
  </section>
  return expanded ? chart : <div className="grid grid-cols-[minmax(0,428fr)_minmax(0,560fr)] gap-ds-36 max-xl:grid-cols-1">
      <StudentInsights key={student.id} studentId={student.id} />
      {chart}
    </div>
}
