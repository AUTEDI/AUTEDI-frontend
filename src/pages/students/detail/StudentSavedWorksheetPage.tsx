import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { getSavedReview } from '../../../apis/review'
import ActionButton from '../../../components/common/ActionButton'
import ReviewCanvas from '../../corrections/components/ReviewCanvas'
import { loadPageImage } from '../../corrections/pageImages'
import { useStudentDetail } from './studentDetailContext'
import useStudentRequest from './useStudentRequest'

export default function StudentSavedWorksheetPage() {
  const { student } = useStudentDetail()
  const { worksheetId = '' } = useParams()
  return /^[1-9]\d*$/.test(worksheetId) && Number.isSafeInteger(Number(worksheetId)) ? <SavedWorksheet key={worksheetId} studentId={student.id} studentName={student.name} worksheetId={Number(worksheetId)} /> : <p role="alert" className="text-body1-medium text-text-accent-red">올바른 첨삭 결과물 주소가 아니에요.</p>
}
function SavedWorksheet({ studentId, studentName, worksheetId }: { studentId: string; studentName: string; worksheetId: number }) {
  const load = useCallback((signal: AbortSignal) => getSavedReview(worksheetId, signal), [worksheetId])
  const { data: review, error, isLoading, reload } = useStudentRequest(studentId, `saved:${worksheetId}`, load)
  const [selectedPage, setSelectedPage] = useState<number | null>(null)
  const [image, setImage] = useState<{ pageId?: number; url?: string; error?: string }>({})
  const [retry, setRetry] = useState(0)
  const page = review?.pages.find(page => page.id === selectedPage) ?? review?.pages[0]
  const pageCount = review?.pages.length ?? 0
  useEffect(() => {
    if (!page) return
    let active = true
    let url: string | undefined
    void loadPageImage(worksheetId, page, pageCount).then(loaded => {
      if (!active) { URL.revokeObjectURL(loaded); return }
      url = loaded
      setImage({ pageId: page.id, url: loaded })
    }).catch((error: unknown) => {
      if (active) setImage({ pageId: page.id, error: error instanceof Error ? error.message : '학습지 사진을 불러오지 못했어요.' })
    })
    return () => { active = false; if (url) URL.revokeObjectURL(url) }
  }, [worksheetId, page, pageCount, retry])
  return <section className="flex min-w-0 flex-col gap-ds-20" aria-label="저장된 첨삭 결과물">
    <div className="flex flex-wrap items-center justify-between gap-ds-12"><Link to={`/students/${studentId}/worksheets`} className="text-label2-medium text-text-brand-strong">첨삭 결과물 목록으로</Link><p className="text-label2-medium text-text-neutral-muted">마지막 저장본 · 읽기 전용</p></div>
    {isLoading ? <p role="status" className="text-body1-medium text-text-neutral-subtle">저장된 결과물을 불러오는 중이에요.</p> : error || !review ? <div><p role="alert" className="mb-ds-12 text-body2-regular text-text-accent-red">{error || '결과물을 찾을 수 없어요.'}</p><ActionButton variant="secondary" onClick={reload}>다시 불러오기</ActionButton></div> : page && <>
      <div className="flex flex-wrap items-center justify-between gap-ds-16"><h2 className="text-h3 text-text-neutral-default">{review.fileName || '첨삭 결과물'}</h2><div className="flex flex-wrap gap-ds-8">{review.pages.map((item, index) => <ActionButton key={item.id} variant={page.id === item.id ? 'primary' : 'secondary'} onClick={() => setSelectedPage(item.id)}>{index + 1}쪽</ActionButton>)}</div></div>
      <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_300px] gap-ds-24 max-lg:grid-cols-1">
        <div className="flex h-[750px] min-w-0 flex-col gap-ds-12">
          {image.pageId === page.id && image.error && <div className="flex items-center gap-ds-12"><p role="alert" className="text-body2-regular text-text-accent-red">{image.error}</p><ActionButton variant="secondary" onClick={() => setRetry(value => value + 1)}>사진 다시 불러오기</ActionButton></div>}
          <div className="pointer-events-none flex min-h-0 flex-1 [&_button]:hidden">
            <ReviewCanvas title={review.fileName} student={studentName} pages={review.pages} imageUrls={image.pageId === page.id && image.url ? { [page.id]: image.url } : {}} imageErrors={image.pageId === page.id && image.error ? { [page.id]: image.error } : {}} onRetryImage={() => {}} pageId={page.id} onPageChange={() => {}} corrections={review.corrections} selectedId={null} onSelect={() => {}} onMoveCorrection={() => {}} comments={review.comments} selectedCommentId={null} onSelectComment={() => {}} onMoveComment={() => {}} tool={null} onToolChange={() => {}} kind="RED" draft={null} onDraw={() => {}} notePositions={{}} onNoteMove={() => {}} />
          </div>
        </div>
        <div className="flex max-h-[750px] flex-col gap-ds-12 overflow-y-auto">
          <h3 className="text-label1-semibold text-text-neutral-default">저장된 피드백</h3>
          {review.corrections.map(item => <article key={`ai-${item.id}`} className="rounded-ds-medium border border-border-neutral-weak p-ds-16 text-body2-regular"><p className="mb-ds-8 whitespace-pre-wrap text-text-neutral-muted">{item.originalText}</p><p className="whitespace-pre-wrap break-words text-text-neutral-default">{item.content}</p>{item.explanation && <p className="mt-ds-8 whitespace-pre-wrap text-text-neutral-subtle">{item.explanation}</p>}</article>)}
          {review.comments.map(item => <article key={`teacher-${item.id}`} className="rounded-ds-medium bg-background-neutral-weak p-ds-16 text-body2-regular text-text-neutral-default"><p className="mb-ds-8 text-label2-semibold">선생님 코멘트</p><p className="whitespace-pre-wrap break-words">{item.content}</p></article>)}
          {!review.corrections.length && !review.comments.length && <p className="text-body2-regular text-text-neutral-subtle">저장된 피드백이 없어요.</p>}
        </div>
      </div>
    </>}
  </section>
}
