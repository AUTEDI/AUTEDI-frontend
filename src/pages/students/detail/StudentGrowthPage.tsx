import { useCallback, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, type TooltipContentProps } from 'recharts'
import { getStudentGrowthReport } from '../../../apis/studentReports'
import chartBack from '../../../assets/students/chart-back.svg'
import infoIcon from '../../../assets/students/info.svg'
import nextIcon from '../../../assets/design-system/3a10b.svg'
import ActionButton from '../../../components/common/ActionButton'
import Select from '../../../components/common/Select'
import type { GrowthArea, GrowthPeriod, GrowthPoint } from '../../../types/student'
import { useStudentDetail } from './studentDetailContext'
import useStudentRequest from './useStudentRequest'

const series = [
  { area: 'GRAMMAR_SPELLING', label: '문법 및 철자', color: 'var(--color-blue-600)' },
  { area: 'VOCABULARY_EXPRESSION', label: '어휘 및 표현', color: 'var(--color-blue-400)' },
  { area: 'SENTENCE_STRUCTURE', label: '문장 구성', color: 'var(--color-blue-800)' },
  { area: 'CONTENT_SUMMARY', label: '내용 및 요약', color: 'var(--color-blue-300)' },
  { area: 'GRAMMAR_MECHANICS', label: '문장 부호', color: 'var(--color-blue-500)' },
] as const satisfies readonly { area: GrowthArea; label: string; color: string }[]
const periodOptions = [{ value: '1M', label: '최근 1개월' }, { value: '3M', label: '최근 3개월' }, { value: '6M', label: '최근 6개월' }, { value: 'ALL', label: '전체 기간' }]
type ChartPoint = { point: GrowthPoint; date: string } & Record<GrowthArea, number | null>
const dateLabel = (date: string) => {
  const parsed = new Date(date)
  return Number.isNaN(parsed.getTime()) ? '날짜 없음' : new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric' }).format(parsed)
}
function chartPoint(point: GrowthPoint): ChartPoint {
  return {
    point, date: dateLabel(point.completedAt),
    ...Object.fromEntries(series.map(({ area }) => {
      const metric = point.areas.find(item => item.area === area)
      return [area, point.aggregationStatus === 'AVAILABLE' && metric && metric.analysisStatus !== 'NOT_ANALYZED' ? metric.errorsPer100Words : null]
    })) as Record<GrowthArea, number | null>,
  }
}
function GrowthTooltip({ active, payload, visible }: Pick<TooltipContentProps, 'active' | 'payload'> & { visible: typeof series[number][] }) {
  const datum = payload?.[0]?.payload as ChartPoint | undefined
  if (!active || !datum) return null
  return <div className="max-w-[260px] rounded-ds-medium border border-border-neutral-weak bg-background-neutral-default p-ds-12 shadow-md">
    <p className="mb-ds-8 break-words text-label2-semibold text-text-neutral-default">{datum.date} · {datum.point.title}</p>
    {visible.map(item => <p key={item.area} className="flex items-center justify-between gap-ds-16 text-label3-medium text-text-neutral-subtle"><span className="flex items-center gap-ds-4"><span className="size-2 rounded-full" style={{ background: item.color }} />{item.label}</span><span>{datum[item.area] === null ? '비교 불가' : datum[item.area]?.toFixed(1)}</span></p>)}
  </div>
}

export default function StudentGrowthPage() {
  const { student } = useStudentDetail()
  const [searchParams, setSearchParams] = useSearchParams()
  const expanded = searchParams.get('view') === 'chart'
  const [period, setPeriod] = useState<GrowthPeriod>('3M')
  const [area, setArea] = useState<GrowthArea | 'ALL'>('ALL')
  const [selected, setSelected] = useState<number | null>(null)
  const load = useCallback((signal: AbortSignal) => getStudentGrowthReport(student.id, period, area === 'ALL' ? undefined : area, signal), [student.id, period, area])
  const { data: report, error, isLoading, isRefreshing, reload } = useStudentRequest(student.id, `${period}:${area}`, load)
  const ordered = [...(report?.points ?? [])].sort((a, b) => a.completedAt.localeCompare(b.completedAt))
  const points = (expanded ? ordered : ordered.slice(-5)).map(chartPoint)
  const choices = series.filter(item => item.area !== 'GRAMMAR_MECHANICS' || area === item.area || report?.series.some(status => status.area === item.area))
  const visible = choices.filter(item => area === 'ALL' || area === item.area)
  const hasValues = points.some(point => visible.some(item => point[item.area] !== null))
  const selectedPoint = ordered.find(point => point.worksheetId === selected)
  const hint = report?.dataStatus === 'INSUFFICIENT_DATA' ? `추이를 비교하려면 최소 ${report.minimumPointCount}개의 비교 가능한 첨삭 기록이 필요해요.` : '그래프를 클릭하면 날짜별 상세 기록을 확인할 수 있어요.'
  const chart = <section aria-label="성장 그래프" aria-busy={isLoading || isRefreshing} className={`flex ${expanded ? 'min-h-[507px]' : 'h-[507px]'} min-w-0 flex-col gap-ds-20 rounded-ds-large border border-border-neutral-weak bg-background-neutral-default p-ds-24`}>
    <div className="flex items-center justify-between gap-ds-12">
      {expanded ? <div className="flex min-w-0 items-center gap-ds-16"><button type="button" aria-label="성장 리포트 요약으로 돌아가기" onClick={() => { setSearchParams({}); setArea('ALL'); setPeriod('3M'); setSelected(null) }} className="shrink-0 cursor-pointer rounded-ds-small focus-visible:outline-2 focus-visible:outline-border-brand-focus"><img src={chartBack} alt="" /></button><h2 className="text-h3 text-text-neutral-default">PROGRESS TRACKER·영역별 오류 감소 추이</h2></div>
        : <><h2 className="text-h3 text-text-neutral-default">PROGRESS TRACKER</h2><Link to="?view=chart" className="group flex shrink-0 items-center gap-ds-4 text-body2-medium text-text-neutral-muted hover:text-text-neutral-subtle">전체 보기<span aria-hidden="true" className="flex size-ds-16 items-center justify-center"><img src={nextIcon} alt="" /></span></Link></>}
    </div>
    {expanded && <div className="flex flex-wrap items-center justify-between gap-ds-16">
      <div role="group" aria-label="그래프 영역 필터" className="flex flex-wrap gap-ds-8">
        {[{ area: 'ALL', label: '전체', color: '' }, ...choices].map(item => <button key={item.area} type="button" aria-pressed={area === item.area} onClick={() => { setArea(item.area as GrowthArea | 'ALL'); setSelected(null) }} className={`flex cursor-pointer items-center gap-ds-8 rounded-ds-full px-ds-12 py-ds-4 text-label3-medium focus-visible:outline-2 focus-visible:outline-border-brand-focus ${area === item.area ? 'bg-background-neutral-secondary text-text-neutral-inverse' : 'bg-background-neutral-weak text-text-neutral-subtle hover:bg-background-neutral-subtle'}`}>{item.color && <span aria-hidden="true" className="size-ds-12 rounded-ds-full" style={{ background: item.color }} />}{item.label}</button>)}
      </div>
      <Select label="성장 그래프 기간" variant="filter" options={periodOptions} value={period} onValueChange={value => { setPeriod(value as GrowthPeriod); setSelected(null) }} />
    </div>}
    <div className="flex min-h-0 flex-1 flex-col">
      <p className="mb-ds-4 text-label3-medium text-text-neutral-muted">100단어당 오류 수</p>
      {isLoading ? <div role="status" className="flex flex-1 items-center justify-center rounded-ds-small bg-background-neutral-weak text-body2-regular text-text-neutral-subtle">성장 기록을 불러오는 중이에요.</div>
        : error ? <div className="flex flex-1 flex-col items-center justify-center gap-ds-12"><p role="alert" className="text-body2-regular text-text-accent-red">{error}</p><ActionButton variant="secondary" onClick={reload}>다시 불러오기</ActionButton></div>
        : !hasValues ? <p role="status" className="flex flex-1 items-center justify-center text-center text-body2-regular text-text-neutral-subtle">{report?.dataStatus === 'EMPTY' ? '아직 완료된 첨삭 기록이 없어요.' : '선택한 조건에 비교 가능한 성장 기록이 없어요.'}</p>
        : <div className="min-h-0 flex-1 overflow-x-auto"><div style={{ height: expanded ? 255 : 280, minWidth: expanded ? Math.max(600, points.length * 120) : 0 }}>
          <ResponsiveContainer width="100%" height={expanded ? 255 : 280} minWidth={0}>
            <LineChart data={points} margin={{ top: 8, right: 16, bottom: 8, left: 0 }} accessibilityLayer onClick={state => {
              if (isRefreshing || state.activeTooltipIndex == null) return
              const datum = points[Number(state.activeTooltipIndex)]
              if (datum) { setSelected(datum.point.worksheetId); if (!expanded) setSearchParams({ view: 'chart' }) }
            }}>
              <CartesianGrid vertical={false} stroke="var(--border-neutral-weak)" />
              <XAxis dataKey="date" orientation="top" axisLine={false} tickLine={false} tick={{ fill: 'var(--text-neutral-subtle)', fontSize: 14 }} height={36} padding={{ left: 16, right: 16 }} />
              <YAxis domain={[0, 'auto']} axisLine={false} tickLine={false} width={42} tickCount={7} interval={0} tick={{ fill: 'var(--text-neutral-muted)', fontSize: 12 }} tickFormatter={value => Number(value).toLocaleString('ko-KR', { maximumFractionDigits: 1 })} />
              <Tooltip filterNull={false} content={props => <GrowthTooltip active={props.active} payload={props.payload} visible={visible} />} />
              {visible.map(item => <Line key={item.area} name={item.label} dataKey={item.area} stroke={item.color} strokeWidth={1.5} type="linear" dot={{ r: 3, fill: item.color, strokeWidth: 0 }} activeDot={{ r: 5 }} connectNulls={false} isAnimationActive={false} />)}
            </LineChart>
          </ResponsiveContainer>
        </div></div>}
    </div>
    {!expanded && <div aria-label="그래프 범례" className="flex flex-wrap justify-end gap-x-ds-16 gap-y-ds-4">{visible.map(item => <span key={item.area} className="flex items-center gap-ds-8 text-label3-semibold text-text-neutral-subtle"><span aria-hidden="true" className="size-[10px] rounded-ds-full" style={{ background: item.color }} />{item.label}</span>)}</div>}
    <div className="flex min-h-[52px] items-center gap-ds-4 rounded-ds-medium bg-background-neutral-weak px-ds-20 py-ds-12 text-label3-medium text-text-neutral-muted"><span aria-hidden="true" className="flex size-ds-16 shrink-0 items-center justify-center"><img src={infoIcon} alt="" /></span><p>{hint}</p></div>
  </section>
  return <>
    {expanded ? chart : <div className="grid grid-cols-[minmax(0,1fr)_560px] gap-ds-36 max-xl:grid-cols-1">
      <div className="flex flex-col gap-ds-36"><section aria-label="AI 인사이트" className="h-[280px] rounded-ds-large border border-border-neutral-weak" /><section aria-label="다음 수업 추천 포인트" className="h-[191px] rounded-ds-large border border-border-neutral-weak" /></div>
      {chart}
    </div>}
    {expanded && report && ordered.length > 0 && <section className="flex flex-col gap-ds-16 rounded-ds-large border border-border-neutral-weak p-ds-24" aria-label="날짜별 첨삭 기록">
      <div className="flex flex-wrap items-center justify-between gap-ds-16"><h2 className="text-h3 text-text-neutral-default">날짜별 상세 기록</h2><Select label="첨삭 기록 선택" variant="filter" placeholder="기록 선택" options={ordered.map(point => ({ value: String(point.worksheetId), label: `${dateLabel(point.completedAt)} · ${point.title}` }))} value={selected === null ? '' : String(selected)} onValueChange={value => setSelected(Number(value))} /></div>
      {selectedPoint ? <><p className="text-label1-semibold text-text-neutral-default">{dateLabel(selectedPoint.completedAt)} · {selectedPoint.title}</p><div className="grid grid-cols-2 gap-ds-16 max-sm:grid-cols-1">{selectedPoint.areas.filter(point => area === 'ALL' || point.area === area).map(point => <div key={point.area} className="rounded-ds-medium bg-background-neutral-weak p-ds-16"><h3 className="mb-ds-8 text-label2-semibold text-text-neutral-default">{series.find(item => item.area === point.area)?.label}</h3><p className="text-body2-regular text-text-neutral-subtle">{point.analysisStatus === 'NOT_ANALYZED' || selectedPoint.aggregationStatus !== 'AVAILABLE' || point.errorsPer100Words === null ? '비교 가능한 분석 값이 없어요.' : `100단어당 오류 ${point.errorsPer100Words.toFixed(1)}개`}</p>{point.representativeFeedback.map((feedback, index) => <div key={index} className="mt-ds-12 text-body2-regular text-text-neutral-default">{feedback.originalText && <p className="text-text-neutral-muted">{feedback.originalText}</p>}<p className="whitespace-pre-wrap break-words">{feedback.content}</p></div>)}</div>)}</div></> : <p className="text-body2-regular text-text-neutral-subtle">그래프의 점이나 위 목록에서 첨삭 기록을 선택해주세요.</p>}
    </section>}
  </>
}
