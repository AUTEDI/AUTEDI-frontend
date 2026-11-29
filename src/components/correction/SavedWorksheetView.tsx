import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router'
import { getSavedReview } from '../../apis/review'
import ActionButton from '../common/ActionButton'
import ReviewCanvas from '../../pages/corrections/components/ReviewCanvas'
import { loadPageImage } from '../../pages/corrections/pageImages'
import useScopedRequest from '../../hooks/useScopedRequest'
import SavedFeedbackPanel, { type SavedFeedbackSelection, type SavedFeedbackTab } from './SavedFeedbackPanel'

export default function SavedWorksheetView({ scope, studentId, studentName = '학생', worksheetId, backTo }: { scope: string; studentId?: string; studentName?: string; worksheetId: number; backTo: string }) {
  const load = useCallback((signal: AbortSignal) => getSavedReview(worksheetId, signal, studentId), [worksheetId, studentId])
  const { data: review, error, isLoading, reload } = useScopedRequest(scope, `saved:${worksheetId}`, load)
  const [selectedPage, setSelectedPage] = useState<number | null>(null)
  const [image, setImage] = useState<{ pageId?: number; url?: string; error?: string }>({})
  const [retry, setRetry] = useState(0)
  const [tab, setTab] = useState<SavedFeedbackTab>('ai')
  const [selection, setSelection] = useState<SavedFeedbackSelection>(null)
  const page = review?.pages.find(page => page.id === selectedPage) ?? review?.pages[0]
  const pageCount = review?.pages.length ?? 0

  function selectFeedback(type: SavedFeedbackTab, id: number) {
    const pageId = type === 'ai'
      ? review?.corrections.find(item => item.id === id)?.regions[0]?.pageId
      : review?.comments.find(item => item.id === id)?.pageId
    setTab(type)
    setSelection(previous => previous?.type === type && previous.id === id ? null : { type, id })
    if (pageId !== undefined) setSelectedPage(pageId)
  }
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
    <div className="flex flex-wrap items-center justify-between gap-ds-12"><Link to={backTo} className="text-label2-medium text-text-brand-strong">첨삭 결과물 목록으로</Link><p className="text-label2-medium text-text-neutral-muted">마지막 저장본 · 읽기 전용</p></div>
    {isLoading ? <p role="status" className="text-body1-medium text-text-neutral-subtle">저장된 결과물을 불러오는 중이에요.</p> : error || !review ? <div><p role="alert" className="mb-ds-12 text-body2-regular text-text-accent-red">{error || '결과물을 찾을 수 없어요.'}</p><ActionButton variant="secondary" onClick={reload}>다시 불러오기</ActionButton></div> : page && <>
      <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_400px] gap-ds-24 max-lg:grid-cols-1">
        <div className="flex h-[652px] min-w-0">
          <ReviewCanvas readOnly title={review.fileName} student={studentName} pages={review.pages} imageUrls={image.pageId === page.id && image.url ? { [page.id]: image.url } : {}} imageErrors={image.pageId === page.id && image.error ? { [page.id]: image.error } : {}} onRetryImage={() => setRetry(value => value + 1)} pageId={page.id} onPageChange={setSelectedPage} corrections={review.corrections} selectedId={selection?.type === 'ai' ? selection.id : null} onSelect={id => selectFeedback('ai', id)} onMoveCorrection={() => {}} comments={review.comments} selectedCommentId={selection?.type === 'manual' ? selection.id : null} onSelectComment={id => selectFeedback('manual', id)} onMoveComment={() => {}} tool={null} onToolChange={() => {}} kind="RED" draft={null} onDraw={() => {}} notePositions={{}} onNoteMove={() => {}} />
        </div>
        <SavedFeedbackPanel review={review} tab={tab} onTabChange={next => { setTab(next); setSelection(null) }} selection={selection} onSelect={selectFeedback} />
      </div>
    </>}
  </section>
}
