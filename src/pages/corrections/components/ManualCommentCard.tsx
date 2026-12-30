import type { TeacherComment } from '../../../apis/review'
import correctionIcon from '../../../assets/design-system/icon-correction.svg'
import suggestionIcon from '../../../assets/design-system/icon-suggestion.svg'
import FeedbackCard from './FeedbackCard'

export type ManualCommentCardProps = {
  comment: TeacherComment
  expanded: boolean
  dimmed?: boolean
  busy?: boolean
  onToggle: () => void
  onDelete?: () => void
  readOnly?: boolean
}

/** 수기 첨삭 카드. AI 첨삭과 같은 카드에 오류/개선 아이콘과 코멘트를 넣는다. 펼치면 코멘트 전체가 보인다. */
export default function ManualCommentCard({ comment, expanded, dimmed, busy, onToggle, onDelete, readOnly }: ManualCommentCardProps) {
  // 이 화면에서 만들지 않는 초록·노랑은 개선 제안(파랑)으로 보여준다.
  const isCorrection = comment.color === 'RED'
  const kindLabel = isCorrection ? '오류 수정' : '개선 제안'
  return (
    <FeedbackCard
      tone={isCorrection ? 'correction' : 'suggestion'}
      icon={isCorrection ? { src: correctionIcon, width: 13.2, height: 12 } : { src: suggestionIcon, width: 16, height: 16 }}
      title={comment.content}
      subtitle={kindLabel}
      wrapTitleWhenExpanded
      menuLabel={`${kindLabel} 수기 첨삭`}
      expanded={expanded}
      dimmed={dimmed}
      busy={busy}
      onToggle={onToggle}
      onDelete={onDelete}
      readOnly={readOnly}
    />
  )
}
