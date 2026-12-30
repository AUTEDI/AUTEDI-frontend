import type { Correction } from '../../../apis/review'
import arrowIcon from '../../../assets/design-system/tool-arrow.svg'
import { areaOf } from './correctionAreas'
import FeedbackCard from './FeedbackCard'

/** 카드 윗줄: 영역 아이콘, → 추천 문장, 영역 이름. 삭제된 항목 카드도 같이 쓴다. */
export function CorrectionSummary({ correction, srSuffix = '' }: { correction: Correction; srSuffix?: string }) {
  const area = areaOf(correction.area)
  const isCorrection = correction.feedbackType === 'CORRECTION'
  const [width, height] = area.size
  return (
    <>
      <span
        className={`flex size-[32px] shrink-0 items-center justify-center rounded-ds-small ${
          isCorrection ? 'bg-background-accent-red-weak' : 'bg-background-brand-weak'
        }`}
      >
        <img src={area.icons[isCorrection ? 0 : 1]} alt="" width={width} height={height} />
      </span>
      <span className="flex min-w-px flex-1 flex-col">
        <span className="flex min-w-px items-center gap-ds-4">
          <span aria-hidden="true" className="flex size-ds-16 shrink-0 items-center justify-center">
            <img src={arrowIcon} alt="" width={11.75} height={10.44} />
          </span>
          <span className="truncate text-body1-medium text-text-neutral-default">{correction.content || correction.originalText}</span>
        </span>
        <span className="text-label3-medium text-text-neutral-muted">
          {area.label}
          <span className="sr-only">
            {isCorrection ? ' 오류 수정' : ' 개선 제안'}
            {srSuffix}
          </span>
        </span>
      </span>
    </>
  )
}

export type CorrectionCardProps = {
  correction: Correction
  expanded: boolean
  /** 다른 첨삭을 고른 동안 흐리게 보인다. 아무것도 고르지 않았으면 모두 진하다. */
  dimmed: boolean
  busy: boolean
  onToggle: () => void
  onDelete: () => void
  /** 최종 저장한 학습지면 더보기(삭제) 버튼을 숨긴다. */
  readOnly?: boolean
}

/** AI 첨삭 카드. 누르면 원문·추천 문장·수정 이유가 펼쳐지고, ⋮에서 삭제한다. */
export default function CorrectionCard({ correction, expanded, dimmed, busy, onToggle, onDelete, readOnly = false }: CorrectionCardProps) {
  const area = areaOf(correction.area)
  const isCorrection = correction.feedbackType === 'CORRECTION'
  const [width, height] = area.size

  return (
    <FeedbackCard
      tone={isCorrection ? 'correction' : 'suggestion'}
      icon={{ src: area.icons[isCorrection ? 0 : 1], width, height }}
      title={correction.content || correction.originalText}
      subtitle={area.label}
      srSuffix={isCorrection ? ' 오류 수정' : ' 개선 제안'}
      menuLabel={`${area.label} AI 첨삭`}
      expanded={expanded}
      dimmed={dimmed}
      busy={busy}
      onToggle={onToggle}
      onDelete={onDelete}
      readOnly={readOnly}
    >
      <div className="flex flex-col gap-ds-16">
        <div className="flex flex-col gap-ds-4 rounded-ds-medium border border-solid border-border-neutral-default bg-background-neutral-weak px-ds-16 py-ds-12">
          <p className="text-label3-semibold text-text-neutral-muted">원문</p>
          <p className="text-body1-regular text-ds-gray-600">{correction.originalText}</p>
        </div>
        <div
          className={`flex flex-col gap-ds-8 rounded-ds-medium border border-solid px-ds-16 py-ds-12 ${
            isCorrection ? 'border-text-accent-red bg-background-accent-red-weak' : 'border-text-brand-strong bg-background-brand-weak'
          }`}
        >
          <div>
            {/* 보완 안내(GUIDANCE)는 원문을 바꾸는 문장이 아니라 덧붙일 내용을 알려준다. */}
            <p className="text-label3-semibold text-text-neutral-muted">{correction.action === 'GUIDANCE' ? '보완 안내' : '추천 문장'}</p>
            <p className="text-body1-medium text-text-neutral-default">{correction.content}</p>
          </div>
          {correction.explanation && (
            <p className={`text-label3-medium ${isCorrection ? 'text-text-accent-red' : 'text-text-brand-strong'}`}>※ {correction.explanation}</p>
          )}
        </div>
      </div>
    </FeedbackCard>
  )
}
