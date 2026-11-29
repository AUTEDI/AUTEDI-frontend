import { useEffect, useRef } from 'react'
import type { Correction } from '../../../apis/review'
import arrowIcon from '../../../assets/design-system/tool-arrow.svg'
import ActionButton from '../../../components/common/ActionButton'
import { areaOf } from './correctionAreas'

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
  onConfirm: () => void
  /** 최종 저장한 학습지면 삭제·확인 버튼을 숨긴다. */
  readOnly?: boolean
}

/** AI 첨삭 카드. 누르면 원문·추천 문장·수정 이유와 삭제·확인 버튼이 펼쳐진다. */
export default function CorrectionCard({ correction, expanded, dimmed, busy, onToggle, onDelete, onConfirm, readOnly = false }: CorrectionCardProps) {
  const cardRef = useRef<HTMLElement>(null)
  // 사진에서 표시를 눌러 펼쳐져도 카드가 보이도록 목록을 스크롤한다.
  useEffect(() => {
    if (expanded) cardRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [expanded])
  const isCorrection = correction.feedbackType === 'CORRECTION'

  return (
    <article
      ref={cardRef}
      className={`flex flex-col gap-ds-20 rounded-ds-medium border border-solid border-border-neutral-default bg-background-neutral-default px-ds-16 pt-ds-12 pb-ds-16 ${
        dimmed ? 'opacity-60' : ''
      } ${expanded ? '' : 'transition-colors hover:bg-background-neutral-weak'}`}
    >
      <button type="button" aria-expanded={expanded} onClick={onToggle} className="flex w-full items-center gap-ds-16 text-left">
        <CorrectionSummary correction={correction} srSuffix={correction.isApplied ? ', 확인함' : ''} />
      </button>

      {expanded && (
        <>
          <div className="flex flex-col gap-ds-16">
            <div className="flex flex-col gap-ds-4 rounded-ds-medium border border-solid border-border-neutral-default px-ds-16 py-ds-12">
              <p className="text-label3-semibold text-text-neutral-subtle">원문</p>
              <p className="text-body1-regular text-ds-gray-600">{correction.originalText}</p>
            </div>
            <div
              className={`flex flex-col gap-ds-8 rounded-ds-medium border border-solid px-ds-16 py-ds-12 ${
                isCorrection ? 'border-text-accent-red' : 'border-text-brand-strong'
              }`}
            >
              <div>
                {/* 보완 안내(GUIDANCE)는 원문을 바꾸는 문장이 아니라 덧붙일 내용을 알려준다. */}
                <p className="text-label3-semibold text-text-neutral-subtle">{correction.action === 'GUIDANCE' ? '보완 안내' : '추천 문장'}</p>
                <p className="text-body1-medium text-text-neutral-default">{correction.content}</p>
              </div>
              {correction.explanation && (
                <p className={`text-label3-medium ${isCorrection ? 'text-text-accent-red' : 'text-text-brand-strong'}`}>
                  ※ {correction.explanation}
                </p>
              )}
            </div>
          </div>
          {!readOnly && (
            <div className="flex justify-end gap-ds-8">
              <ActionButton size="sm" variant="secondary" disabled={busy} onClick={onDelete}>
                삭제
              </ActionButton>
              <ActionButton size="sm" variant="neutral" disabled={busy} onClick={onConfirm}>
                확인
              </ActionButton>
            </div>
          )}
        </>
      )}
    </article>
  )
}
