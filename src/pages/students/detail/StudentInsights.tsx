import { useState } from 'react'
import lightbulbIcon from '../../../assets/students/lightbulb.svg'
import reloadIcon from '../../../assets/students/insight-reload.svg'
import reloadHoverIcon from '../../../assets/students/insight-reload-hover.svg'
import copyIcon from '../../../assets/students/insight-copy.svg'
import ActionButton from '../../../components/common/ActionButton'
import { useAuthStore } from '../../../stores/useAuthStore'
import type { StudentInsights as Insights } from '../../../types/studentInsight'
import { areaOf } from '../../corrections/components/correctionAreas'
import useStudentInsights from './useStudentInsights'

function emptyMessage(data: Insights): string {
  switch (data.status) {
    case 'EMPTY': return '아직 완료된 첨삭 기록이 없어요.'
    case 'INSUFFICIENT_DATA': return `AI 인사이트를 만들려면 분석 가능한 첨삭 결과물이 최소 ${data.minimumResultCount}건 필요해요.`
    case 'NO_FEEDBACK': return '분석할 수 있는 확정 피드백이 없어요.'
    case 'NOT_GENERATED': return '완료된 첨삭 기록을 바탕으로 AI 인사이트를 생성해 보세요.'
    case 'READY': return '확정 피드백에서 뚜렷한 패턴을 찾지 못했어요.'
  }
}

export default function StudentInsights({ studentId }: { studentId: string }) {
  const { data, error, isLoading, isRefreshing, reload, generate, isGenerating, generationError } = useStudentInsights(studentId)
  const owner = useAuthStore(state => state.user)
  const [copyNotice, setCopyNotice] = useState<{ data: Insights; message: string; success: boolean } | null>(null)
  const notice = copyNotice?.data === data ? copyNotice : null
  const ready = data?.status === 'READY'
  const canGenerate = data && ['NOT_GENERATED', 'READY'].includes(data.status)
  const busy = isLoading || isRefreshing || isGenerating
  const insights = ready ? data.insights : []
  const coachingPoints = ready ? data.coachingPoints : []

  async function copyCoachingPoints() {
    if (!data || !coachingPoints.length) return
    try {
      await navigator.clipboard.writeText(coachingPoints.map(point => point.content).join('\n\n'))
      if (useAuthStore.getState().user === owner) setCopyNotice({ data, success: true, message: '다음 수업 추천 포인트를 복사했어요.' })
    } catch {
      if (useAuthStore.getState().user === owner) setCopyNotice({ data, success: false, message: '내용을 복사하지 못했어요. 다시 시도해주세요.' })
    }
  }

  return <div className="flex min-w-0 flex-col gap-ds-36">
    <section aria-label="AI 인사이트" aria-busy={busy} className="flex min-h-0 min-w-0 flex-[280_0_280px] flex-col gap-ds-24 rounded-ds-large border border-border-neutral-weak px-ds-24 py-ds-20">
      <div className="flex flex-wrap items-center justify-between gap-ds-16">
        <h2 className="text-h3 text-text-neutral-default">AI 인사이트</h2>
        {canGenerate && (ready ? <button type="button" disabled={busy || Boolean(error)} aria-busy={isGenerating || undefined} onClick={() => void generate()} className="group flex shrink-0 cursor-pointer items-center gap-ds-4 rounded-[4px] text-label2-medium text-ds-gray-400 enabled:hover:text-ds-gray-500 focus-visible:text-ds-gray-500 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-border-brand-focus disabled:cursor-not-allowed disabled:opacity-50">
          <span aria-hidden="true" className="flex size-ds-16 shrink-0 items-center justify-center">
            <img src={reloadIcon} alt="" className="max-w-none group-enabled:group-hover:hidden group-focus-visible:hidden" />
            <img src={reloadHoverIcon} alt="" className="hidden max-w-none group-enabled:group-hover:block group-focus-visible:block" />
          </span>
          {isGenerating ? '생성 중…' : '업데이트'}
        </button> : <ActionButton variant="secondary" disabled={busy || Boolean(error)} onClick={() => void generate()}>{isGenerating ? '생성 중…' : '생성하기'}</ActionButton>)}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto" tabIndex={0} aria-label="AI 인사이트 내용">
        {isLoading && <p role="status" className="text-body2-regular text-ds-gray-500">인사이트를 불러오는 중이에요.</p>}
        {isGenerating && <p role="status" className="mb-ds-12 text-caption text-ds-gray-500">첨삭 기록을 분석하고 있어요. 잠시만 기다려주세요.</p>}
        {error && <div className="mb-ds-12 flex flex-col items-start gap-ds-8"><p role="alert" className="text-caption text-text-accent-red">{error}</p><ActionButton variant="secondary" disabled={busy} onClick={reload}>다시 불러오기</ActionButton></div>}
        {generationError && <p role="alert" className="mb-ds-12 text-caption text-text-accent-red">{generationError}</p>}
        {data?.isStale && <p className="mb-ds-12 text-caption text-ds-gray-500">첨삭 기록이 변경됐어요. 업데이트하면 최신 기록을 반영할 수 있어요.</p>}
        {insights.length ? <ul className="flex flex-col gap-ds-24">{insights.map((item, index) => {
          const area = areaOf(item.area)
          const correction = item.kind === 'ERROR_PATTERN'
          return <li key={`${item.title}:${index}`} className="flex items-center gap-ds-12">
            <span aria-hidden="true" className={`flex size-ds-32 shrink-0 items-center justify-center rounded-ds-small ${correction ? 'bg-background-accent-red-weak' : 'bg-background-brand-weak'}`}><img src={area.icons[correction ? 0 : 1]} alt="" /></span>
            <div className="flex min-w-0 flex-1 flex-col gap-ds-4"><h3 className="break-words text-label1-semibold text-text-neutral-default">{item.title}</h3><p className="whitespace-pre-wrap break-words text-caption text-ds-gray-400">{item.description}</p></div>
          </li>
        })}</ul> : data && !isGenerating && <p className="text-body2-regular text-ds-gray-500">{emptyMessage(data)}</p>}
      </div>
    </section>
    <section aria-label="다음 수업 추천 포인트" aria-busy={busy} className="flex min-h-0 min-w-0 flex-[191_0_191px] flex-col gap-ds-24 rounded-ds-large border border-border-neutral-weak px-ds-24 py-ds-20">
      <div className="flex flex-wrap items-center justify-between gap-ds-16">
        <h2 className="text-h3 text-text-neutral-default">다음 수업 추천 포인트</h2>
        <button type="button" disabled={busy || !coachingPoints.length} onClick={() => void copyCoachingPoints()} className="flex shrink-0 cursor-pointer items-center gap-ds-4 rounded-[4px] text-label2-medium text-ds-gray-400 enabled:hover:text-ds-gray-500 focus-visible:text-ds-gray-500 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-border-brand-focus disabled:cursor-not-allowed disabled:opacity-50">
          <span aria-hidden="true" className="size-ds-16 shrink-0 bg-current mask-center mask-no-repeat" style={{ maskImage: `url("${copyIcon}")` }} />
          {notice?.success ? '복사됨' : '내용 복사'}
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto" tabIndex={0} aria-label="다음 수업 추천 내용">
        {notice && <p role={notice.success ? 'status' : 'alert'} className={notice.success ? 'sr-only' : 'mb-ds-8 text-caption text-text-accent-red'}>{notice.message}</p>}
        {coachingPoints.length ? <ul className="flex flex-col gap-ds-16">{coachingPoints.map((point, index) => <li key={index} className="flex items-start gap-ds-8"><span aria-hidden="true" className="flex size-ds-24 shrink-0 items-center justify-center"><img src={lightbulbIcon} alt="" /></span><p className="min-w-0 whitespace-pre-wrap break-words text-label2-medium text-ds-gray-500">{point.content}</p></li>)}</ul>
          : <p className="text-body2-regular text-ds-gray-500">{isLoading ? '추천 포인트를 불러오는 중이에요.' : isGenerating ? '다음 수업 추천 포인트를 준비하고 있어요.' : ready ? '현재 피드백에서 추천할 수업 포인트를 찾지 못했어요.' : 'AI 인사이트를 생성하면 추천 포인트를 함께 확인할 수 있어요.'}</p>}
      </div>
    </section>
  </div>
}
