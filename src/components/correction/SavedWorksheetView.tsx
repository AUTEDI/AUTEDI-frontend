import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import type { Review } from '../../apis/review'
import backIcon from '../../assets/students/back.svg'
import ActionButton from '../common/ActionButton'
import PdfWorksheetPages from '../../pages/corrections/components/PdfWorksheetPages'
import ReviewCanvas from '../../pages/corrections/components/ReviewCanvas'
import { buildPdf, downloadPdf, PdfLibraryLoadError } from '../../pages/corrections/exportPdf'
import { loadPageImage } from '../../pages/corrections/pageImages'
import { savedReviewQuery } from '../../queries/queries'
import useApiQuery from '../../queries/useApiQuery'
import SavedFeedbackPanel, { type SavedFeedbackSelection, type SavedFeedbackTab } from './SavedFeedbackPanel'
import WorksheetPdfFooter from './WorksheetPdfFooter'

export default function SavedWorksheetView({ studentId, studentName = '학생', worksheetId, backTo }: { studentId?: string; studentName?: string; worksheetId: number; backTo: string }) {
  const { data: review, error, isLoading, reload } = useApiQuery(savedReviewQuery(worksheetId, studentId))
  const [selectedPage, setSelectedPage] = useState<number | null>(null)
  const [image, setImage] = useState<{ pageId?: number; url?: string; error?: string }>({})
  const [retry, setRetry] = useState(0)
  const [tab, setTab] = useState<SavedFeedbackTab>('ai')
  const [selection, setSelection] = useState<SavedFeedbackSelection>(null)
  const [exporting, setExporting] = useState(false)
  const [exportError, setExportError] = useState<{ message: string; needsReload: boolean } | null>(null)
  const [exportPages, setExportPages] = useState<{ review: Review; imageUrls: Record<number, string> } | null>(null)
  const exportRef = useRef<HTMLDivElement>(null)
  const exportController = useRef<AbortController | null>(null)
  const page = review?.pages.find(page => page.id === selectedPage) ?? review?.pages[0]
  const pageCount = review?.pages.length ?? 0
  const canExport = review?.saveStatus === 'COMPLETED' && pageCount > 0

  useEffect(() => () => exportController.current?.abort(), [])

  async function savePdf() {
    const root = exportRef.current
    if (!canExport || !review || !root || exportController.current) return
    const controller = new AbortController()
    const { signal } = controller
    exportController.current = controller
    setExporting(true)
    setExportError(null)
    const urls = new Set<string>()
    signal.addEventListener('abort', () => {
      urls.forEach(url => URL.revokeObjectURL(url))
    }, { once: true })

    try {
      const images = await Promise.all(review.pages.map(async item => {
        const url = await loadPageImage(worksheetId, item, pageCount)
        if (signal.aborted) URL.revokeObjectURL(url)
        signal.throwIfAborted()
        urls.add(url)
        return [item.id, url] as const
      }))
      setExportPages({ review, imageUrls: Object.fromEntries(images) })
      const pdf = await buildPdf(root, pageCount, signal)
      signal.throwIfAborted()
      downloadPdf(pdf, review.title || review.fileName)
    } catch (error) {
      if (!signal.aborted) {
        setExportError({
          message: error instanceof Error ? error.message : 'PDF를 만들지 못했어요. 다시 시도해 주세요.',
          needsReload: error instanceof PdfLibraryLoadError,
        })
      }
    } finally {
      const wasCancelled = signal.aborted
      controller.abort()
      exportController.current = null
      if (!wasCancelled) {
        setExportPages(null)
        setExporting(false)
      }
    }
  }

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
    <div className="flex flex-wrap items-center justify-between gap-ds-12">
      <Link to={backTo} className="flex w-fit items-center gap-ds-8 rounded-[4px] text-label2-medium text-ds-gray-500 hover:text-text-neutral-default focus-visible:text-text-neutral-default focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-border-brand-focus">
        <span aria-hidden="true" className="size-ds-16 shrink-0 -scale-x-100 bg-current mask-center mask-no-repeat" style={{ maskImage: `url("${backIcon}")` }} />
        첨삭 결과물 목록으로
      </Link>
      <p className="text-label2-medium text-text-neutral-muted">마지막 저장본 · 읽기 전용</p>
    </div>
    {isLoading ? <p role="status" className="text-body1-medium text-text-neutral-subtle">저장된 결과물을 불러오는 중이에요.</p> : error || !review ? <div><p role="alert" className="mb-ds-12 text-body2-regular text-text-accent-red">{error || '결과물을 찾을 수 없어요.'}</p><ActionButton variant="secondary" onClick={reload}>다시 불러오기</ActionButton></div> : page && <>
      <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_400px] gap-ds-24 max-lg:grid-cols-1">
        <div className="flex h-[652px] min-w-0">
          <ReviewCanvas readOnly title={review.title} student={studentName} pages={review.pages} imageUrls={image.pageId === page.id && image.url ? { [page.id]: image.url } : {}} imageErrors={image.pageId === page.id && image.error ? { [page.id]: image.error } : {}} onRetryImage={() => setRetry(value => value + 1)} pageId={page.id} onPageChange={setSelectedPage} corrections={review.corrections} selectedId={selection?.type === 'ai' ? selection.id : null} onSelect={id => selectFeedback('ai', id)} onMoveCorrection={() => {}} comments={review.comments} selectedCommentId={selection?.type === 'manual' ? selection.id : null} onSelectComment={id => selectFeedback('manual', id)} onMoveComment={() => {}} tool={null} onToolChange={() => {}} kind="RED" draft={null} onDraw={() => {}} notePositions={{}} onNoteMove={() => {}} />
        </div>
        <SavedFeedbackPanel review={review} tab={tab} onTabChange={next => { setTab(next); setSelection(null) }} selection={selection} onSelect={selectFeedback}
          footer={canExport && <WorksheetPdfFooter saving={exporting} error={exportError?.message ?? ''} needsReload={exportError?.needsReload} onSave={() => void savePdf()} />} />
      </div>
      {canExport && <PdfWorksheetPages ref={exportRef} review={exportPages?.review ?? review} title={exportPages?.review.title ?? review.title}
        student={studentName} imageUrls={exportPages?.imageUrls ?? null} />}
    </>}
  </section>
}
