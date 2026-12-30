import type { Ref } from 'react'
import type { Review } from '../../../apis/review'
import ReviewCanvas, { type NotePosition } from './ReviewCanvas'

type Props = {
  ref: Ref<HTMLDivElement>
  review: Review
  title: string
  student: string
  imageUrls: Readonly<Record<number, string>> | null
  notePositions?: Readonly<Record<string, NotePosition>>
}

const noop = () => {}

/** PDF로 캡처할 페이지를 선택 상태와 편집 도구 없이 그린다. */
export default function PdfWorksheetPages({ ref, review, title, student, imageUrls, notePositions = {} }: Props) {
  return <div ref={ref} aria-hidden="true" inert className="pointer-events-none fixed top-0 -left-[10000px] w-[1000px]">
    {imageUrls && review.pages.map(page => <div key={page.id} className="flex h-[1300px]">
      <ReviewCanvas readOnly title={title} student={student} pages={review.pages}
        imageUrls={imageUrls} imageErrors={{}} onRetryImage={noop} pageId={page.id} onPageChange={noop}
        corrections={review.corrections} selectedId={null} onSelect={noop} onMoveCorrection={noop}
        comments={review.comments} selectedCommentId={null} onSelectComment={noop} onMoveComment={noop}
        tool={null} onToolChange={noop} kind="RED" draft={null} onDraw={noop} notePositions={notePositions} onNoteMove={noop} />
    </div>)}
  </div>
}
