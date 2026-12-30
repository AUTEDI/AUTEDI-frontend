import { useId, type ReactNode } from 'react'
import type { Review } from '../../apis/review'
import correctionIcon from '../../assets/design-system/icon-correction.svg'
import suggestionIcon from '../../assets/design-system/icon-suggestion.svg'
import CorrectionCard from '../../pages/corrections/components/CorrectionCard'
import ManualCommentCard from '../../pages/corrections/components/ManualCommentCard'

export type SavedFeedbackTab = 'ai' | 'manual'
export type SavedFeedbackSelection = { type: SavedFeedbackTab; id: number } | null

export default function SavedFeedbackPanel({ review, tab, onTabChange, selection, onSelect, footer }: {
  review: Review
  tab: SavedFeedbackTab
  onTabChange: (tab: SavedFeedbackTab) => void
  selection: SavedFeedbackSelection
  onSelect: (type: SavedFeedbackTab, id: number) => void
  footer?: ReactNode
}) {
  const id = useId()
  return <aside aria-label="저장된 첨삭 목록" className="flex h-[652px] min-w-0 flex-col px-ds-24 max-sm:px-0">
    <div role="tablist" aria-label="첨삭 종류" className="flex shrink-0">
      {(['ai', 'manual'] as const).map(type => <button key={type} id={`${id}-${type}`} type="button" role="tab" aria-selected={tab === type} aria-controls={`${id}-panel-${type}`} onClick={() => onTabChange(type)} className={`h-ds-48 flex-1 border-solid ${tab === type ? 'border-b-2 border-border-neutral-strong text-label2-semibold text-text-neutral-default' : 'border-b border-border-neutral-disabled text-label2-medium text-text-neutral-muted hover:text-text-neutral-default'}`}>
        {type === 'ai' ? 'AI 첨삭' : '수기 첨삭'}
      </button>)}
    </div>
    <div id={`${id}-panel-${tab}`} role="tabpanel" aria-labelledby={`${id}-${tab}`} className="relative min-h-0 flex-1 overflow-y-auto pt-ds-24 pb-ds-16">
      <div className="flex flex-col gap-ds-16">
        <div className="flex flex-wrap items-center justify-between gap-ds-12">
          <h3 className="flex items-center gap-ds-8"><span className="text-h3 text-text-neutral-default">{tab === 'ai' ? 'AI 첨삭' : '저장된 수기 첨삭'}</span><span className="text-body1-medium text-text-neutral-muted">{tab === 'ai' ? review.corrections.length : review.comments.length}개</span></h3>
          {tab === 'ai' && <div className="flex items-center gap-ds-12 text-label3-semibold">
            <span className="flex items-center gap-ds-4 text-text-accent-red"><img src={correctionIcon} alt="" width={13.2} height={12} />오류 수정</span>
            <span className="flex items-center gap-ds-4 text-text-brand-strong"><img src={suggestionIcon} alt="" width={16} height={16} />개선 제안</span>
          </div>}
        </div>
        {tab === 'ai' ? review.corrections.length ? <ul className="flex flex-col gap-ds-10">
          {review.corrections.map(correction => <li key={correction.id}><CorrectionCard readOnly correction={correction} expanded={selection?.type === 'ai' && selection.id === correction.id} dimmed={selection?.type === 'ai' && selection.id !== correction.id} busy={false} onToggle={() => onSelect('ai', correction.id)} onDelete={() => {}} /></li>)}
        </ul> : <p className="text-body2-regular text-text-neutral-subtle">저장된 AI 첨삭이 없어요.</p>
          : review.comments.length ? <ul className="flex flex-col gap-ds-10">{review.comments.map(comment => <li key={comment.id}><ManualCommentCard readOnly comment={comment} expanded={selection?.type === 'manual' && selection.id === comment.id} dimmed={selection?.type === 'manual' && selection.id !== comment.id} onToggle={() => onSelect('manual', comment.id)} /></li>)}</ul>
            : <p className="text-body2-regular text-text-neutral-subtle">저장된 수기 첨삭이 없어요.</p>}
      </div>
    </div>
    {footer}
  </aside>
}
