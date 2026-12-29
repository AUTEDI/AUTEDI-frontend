import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router'
import {
  createComment,
  deleteComment,
  completeWorksheet,
  deleteCorrection,
  getDeletedCorrections,
  getReview,
  moveCorrection,
  restoreCorrection,
  resumeWorksheet,
  saveDraft,
  type Correction,
  type Region,
  type Review,
  type TeacherComment,
} from '../../apis/review'
import correctionIcon from '../../assets/design-system/icon-correction.svg'
import suggestionIcon from '../../assets/design-system/icon-suggestion.svg'
import chevronIcon from '../../assets/design-system/icon-chevron-down.svg'
import { ApiError } from '../../apis/client'
import { invalidateWorksheetQueries } from '../../queries/invalidate'
import ActionButton from '../../components/common/ActionButton'
import CompleteModal from './components/CompleteModal'
import CorrectionCard from './components/CorrectionCard'
import CorrectionLayout from './components/CorrectionLayout'
import { SIDE_PANEL_WIDTH_CLASS, WORKSPACE_HEIGHT_CLASS } from './components/correctionSizes'
import DeletedCorrectionsPanel from './components/DeletedCorrectionsPanel'
import type { CommentKind, CommentTool } from './components/commentTools'
import ManualCommentPanel from './components/ManualCommentPanel'
import PdfReloadNotice from './components/PdfReloadNotice'
import ReviewCanvas, { type NotePosition } from './components/ReviewCanvas'
import { loadWorksheetMeta } from '../../utils/worksheetMeta'
import { buildPdf, downloadPdf, PdfLibraryLoadError, preloadPdfLibraries } from './exportPdf'
import { loadPageImage } from './pageImages'
import { trackEvent } from '../../analytics/client'
import { createCorrectionFlow, flowIdFromState } from '../../analytics/correctionFlow'
import type { ReviewLocationState } from '../../components/correction/correctionLink'

const errorMessage = (error: unknown, fallback: string) => (error instanceof Error ? error.message : fallback)
const isStale = (error: unknown) => error instanceof ApiError && error.status === 412
const isCompleted = (error: unknown) => error instanceof ApiError && error.code === 'WORKSHEET_003'
// 저장 조건(제목·학생 등)이 모자라 임시 저장·완료를 못 할 때. 예전에 학생 없이 만든 학습지가 여기 걸린다.
const isMissingInfo = (error: unknown) => error instanceof ApiError && error.code === 'WORKSHEET_002'
const MISSING_INFO_MESSAGE = '학습지에 학생이 지정되지 않아 저장할 수 없어요. 학생을 등록해 지정한 뒤 다시 시도해 주세요.'
const RESUME_FAILED_MESSAGE = '마지막 임시 저장본을 불러오지 못해 지금 작업 중인 내용을 보여드려요.'

/**
 * 마지막 임시 저장본으로 되돌려 이어쓴다(저장 이후 편집은 사라진다). 정확한 지금 학습지 ETag가 필요해 검토 화면을 먼저 받는다.
 * 그 사이 다른 곳에서 바뀌어 412가 나면 한 번만 다시 받아 시도한다.
 * 되돌리지 못하면 지금 작업본과 실패 여부를 돌려준다.
 */
async function requestResumedReview(worksheetId: number): Promise<{ review: Review; resumeFailed: boolean }> {
  const current = await getReview(worksheetId)
  if (current.saveStatus !== 'TEMP_SAVED' || !current.worksheetEtag) return { review: current, resumeFailed: current.saveStatus !== 'COMPLETED' }
  try {
    return { review: await resumeWorksheet(worksheetId, current.worksheetEtag), resumeFailed: false }
  } catch (error) {
    if (!isStale(error)) return { review: current, resumeFailed: true }
  }
  const latest = await getReview(worksheetId)
  if (!latest.worksheetEtag) return { review: latest, resumeFailed: true }
  try {
    return { review: await resumeWorksheet(worksheetId, latest.worksheetEtag), resumeFailed: false }
  } catch {
    return { review: latest, resumeFailed: true }
  }
}

// 진행 중인 이어쓰기 요청. 개발 모드에서 화면이 두 번 마운트돼도 이어쓰기는 한 번만 보낸다(두 번 보내면 ETag가 바뀌어 412가 난다).
const resumeRequests = new Map<number, ReturnType<typeof requestResumedReview>>()
function loadResumedReview(worksheetId: number) {
  const pending = resumeRequests.get(worksheetId)
  if (pending) return pending
  const request = requestResumedReview(worksheetId).finally(() => resumeRequests.delete(worksheetId))
  resumeRequests.set(worksheetId, request)
  return request
}

/** AI 첨삭 4단계: 생성된 첨삭을 학습지 위에서 확인하고 고른다. */
export default function CorrectionReviewPage() {
  const worksheetId = Number(useParams().worksheetId)
  const navigate = useNavigate()
  const location = useLocation()
  const [analytics] = useState(() => createCorrectionFlow(trackEvent, flowIdFromState(location.state)))
  // 목록에서 임시 저장 학습지를 열었으면 마지막 임시 저장본으로 이어쓴다. 새로고침 때 다시 되돌리지 않도록 처음 한 번만 읽는다.
  const [openState] = useState(() => location.state as (ReviewLocationState & Record<string, unknown>) | null)
  const resumeOnOpen = openState?.resume === true
  // 업로드 때 고른 제목·학생(이 브라우저에 저장됨). 제목이 없으면 파일 이름을 쓴다.
  const [meta] = useState(() => loadWorksheetMeta(worksheetId))
  const [completeOpen, setCompleteOpen] = useState(false)
  // PDF는 첨삭 완료를 누르는 순간 만들기 시작한다(첨삭이 확정되는 시점이라 내용이 낡지 않는다).
  // 만드는 동안(building) 화면 밖에 페이지별 학습지를 그려 두고 이미지로 뜬다.
  const [pdf, setPdf] = useState<{ status: 'idle' | 'building' } | { status: 'ready'; blob: Blob } | { status: 'error'; message: string; needsReload: boolean }>({
    status: 'idle',
  })
  // 다 만들기 전에 PDF 저장하기를 눌렀으면, 다 만들어지는 대로 바로 내려받는다.
  const [waitingPdf, setWaitingPdf] = useState(false)
  const wantPdfRef = useRef(false)
  const exportRef = useRef<HTMLDivElement>(null)
  useEffect(preloadPdfLibraries, [])
  const [review, setReview] = useState<Review | null>(null)
  const [loadError, setLoadError] = useState('')
  const [imageUrls, setImageUrls] = useState<Record<number, string>>({})
  // 사진을 못 받은 페이지. 사진 자리에 에러와 다시 시도 버튼을 보여준다.
  const [imageErrors, setImageErrors] = useState<Record<number, string>>({})
  // 받은 사진 주소. 화면을 떠날 때 한 번에 해제한다. 떠난 뒤(null)에 도착한 주소는 바로 해제한다.
  const imageUrlsRef = useRef<string[] | null>([])
  const [pageId, setPageId] = useState<number | null>(null)
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [busyId, setBusyId] = useState<number | null>(null)
  const [actionError, setActionError] = useState('')
  // AI 첨삭 탭에서 삭제된 항목 화면을 보고 있는지. 삭제 목록은 검토 조회에 없어 따로 받는다(null이면 받는 중).
  const [showDeleted, setShowDeleted] = useState(false)
  const [deleted, setDeleted] = useState<Correction[] | null>(null)
  const [deletedError, setDeletedError] = useState('')
  // 수기 첨삭: 고른 도구·유형, 사진에서 끌어 고른 영역, 저장된 목록에서 고른 코멘트
  const [tab, setTab] = useState<'ai' | 'manual'>('ai')
  // null이면 손 모드(표시 옮기기·확대 시 사진 옮기기)
  const [tool, setTool] = useState<CommentTool | null>(null)
  const [kind, setKind] = useState<CommentKind>('RED')
  // 골라 둔 영역과 그때 쓴 도구. 도구를 바꾸면 미리보기 모양도 바뀐다.
  const [draft, setDraft] = useState<{ region: Region; tool: CommentTool } | null>(null)
  const [selectedCommentId, setSelectedCommentId] = useState<number | null>(null)
  const [commentBusy, setCommentBusy] = useState(false)
  const [commentError, setCommentError] = useState('')
  // shortcut: 메모 자리는 저장할 API 필드가 없어 이 화면에서만 기억한다, 백엔드에 필드가 생기면 함께 저장한다.
  const [notePositions, setNotePositions] = useState<Record<string, NotePosition>>({})

  const validId = Number.isInteger(worksheetId)

  useEffect(() => {
    if (!validId) return
    let active = true
    const load = resumeOnOpen ? loadResumedReview(worksheetId) : getReview(worksheetId).then((review) => ({ review, resumeFailed: false }))
    load
      .then(({ review: loaded, resumeFailed }) => {
        if (!active) return
        analytics.view('review')
        if (resumeOnOpen) {
          // 되돌린 뒤라 삭제 목록도 바뀌었을 수 있다.
          getDeletedCorrections(worksheetId)
            .then((items) => active && setDeleted(items))
            .catch((error: unknown) => active && setDeletedError(errorMessage(error, '삭제된 첨삭을 불러오지 못했어요.')))
          // 새로고침하면 지금 편집을 되돌리지 않고 그대로 연다.
          navigate('.', { replace: true, state: { ...openState, resume: false } })
          if (resumeFailed) setActionError(RESUME_FAILED_MESSAGE)
        }
        setReview(loaded)
        setPageId(loaded.pages[0].id)
        // 페이지 사진은 각각 받아 오는 대로 보여준다. 하나를 못 받아도 첨삭 목록은 볼 수 있다.
        loaded.pages.forEach((page) => {
          loadPageImage(worksheetId, page, loaded.pages.length)
            .then((url) => {
              if (keepImageUrl(url) && active) setImageUrls((prev) => ({ ...prev, [page.id]: url }))
            })
            .catch((error: unknown) => {
              if (active) setImageErrors((prev) => ({ ...prev, [page.id]: errorMessage(error, '학습지 사진을 불러오지 못했어요.') }))
            })
        })
      })
      .catch((error: unknown) => {
        if (active) {
          analytics.record('Correction Review Load Failed')
          setLoadError(errorMessage(error, '첨삭 결과를 불러오지 못했어요.'))
        }
      })
    return () => {
      active = false
    }
  }, [worksheetId, validId, analytics, resumeOnOpen, openState, navigate])

  // 삭제 목록을 새로 받는다. 복원에 쓸 ETag가 삭제할 때 바뀌므로 지운 뒤에도 다시 받는다.
  // 삭제 목록 요청 번호. 늦게 온 응답이 그 뒤의 복원·삭제 결과를 덮어쓰지 않게 가장 최근 요청의 응답만 쓴다.
  const deletedRequestRef = useRef(0)
  const loadDeleted = () => {
    const requestId = ++deletedRequestRef.current
    return getDeletedCorrections(worksheetId)
      .then((items) => {
        if (requestId !== deletedRequestRef.current) return
        setDeleted(items)
        setDeletedError('')
      })
      .catch((error: unknown) => {
        if (requestId === deletedRequestRef.current) setDeletedError(errorMessage(error, '삭제된 첨삭을 불러오지 못했어요.'))
      })
  }

  useEffect(() => {
    if (!validId) return
    void loadDeleted()
    // 화면을 떠나면 진행 중인 응답을 버린다.
    return () => {
      deletedRequestRef.current += 1
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 학습지가 바뀔 때만 다시 받는다.
  }, [worksheetId, validId])

  useEffect(() => {
    const urls: string[] = []
    imageUrlsRef.current = urls
    return () => {
      imageUrlsRef.current = null
      urls.forEach((url) => URL.revokeObjectURL(url))
    }
  }, [])

  /** 받은 사진 주소를 보관한다. 이미 화면을 떠났으면 해제하고 false를 돌려준다. */
  const keepImageUrl = (url: string) => {
    if (!imageUrlsRef.current) {
      URL.revokeObjectURL(url)
      return false
    }
    imageUrlsRef.current.push(url)
    return true
  }

  // 못 받은 사진을 다시 받는다.
  const retryImage = (pageId: number) => {
    const page = review?.pages.find((item) => item.id === pageId)
    if (!review || !page) return
    setImageErrors((prev) => {
      const next = { ...prev }
      delete next[pageId]
      return next
    })
    loadPageImage(worksheetId, page, review.pages.length)
      .then((url) => {
        if (keepImageUrl(url)) setImageUrls((prev) => ({ ...prev, [pageId]: url }))
      })
      .catch((error: unknown) => {
        if (imageUrlsRef.current) setImageErrors((prev) => ({ ...prev, [pageId]: errorMessage(error, '학습지 사진을 불러오지 못했어요.') }))
      })
  }

  // 쓰기 요청이 실패했을 때 보여줄 문구. 다른 곳에서 바뀌었으면(412) 최신으로 다시 받고, 최종 저장된 학습지(409)면 읽기 전용으로 바꾼다.
  const writeError = async (error: unknown, fallback: string) => {
    if (isCompleted(error)) {
      setReview((prev) => prev && { ...prev, saveStatus: 'COMPLETED' })
      return '최종 저장된 첨삭이라 더 이상 고칠 수 없어요.'
    }
    if (isStale(error)) return reloadLatest('다른 곳에서 바뀐 내용이 있어 최신 내용으로 다시 불러왔어요. 한 번 더 시도해 주세요.')
    return errorMessage(error, fallback)
  }

  // 최신 검토 내용을 다시 받아 화면에 반영한다. 다시 받기에 성공했을 때만 successMessage를 돌려주고, 실패하면 새로고침을 안내한다.
  const reloadLatest = async (successMessage: string) => {
    void loadDeleted()
    try {
      const latest = await getReview(worksheetId)
      setReview((prev) => prev && { ...latest, pages: prev.pages })
      return successMessage
    } catch {
      return '다른 곳에서 바뀐 내용이 있는데 최신 내용을 불러오지 못했어요. 새로고침한 뒤 다시 시도해 주세요.'
    }
  }

  const replace = (next: Correction) =>
    setReview((prev) => prev && { ...prev, corrections: prev.corrections.map((item) => (item.id === next.id ? next : item)) })

  // 카드나 사진 위 표시를 고르면 펼치고, 그 첨삭이 있는 페이지로 넘어간다.
  const select = (correction: Correction) => {
    const opening = selectedId !== correction.id
    setSelectedId(opening ? correction.id : null)
    const regionPage = correction.regions[0]?.pageId
    if (opening && regionPage !== undefined) setPageId(regionPage)
  }

  const run = async (correction: Correction, action: () => Promise<void>, fallback: string) => {
    setBusyId(correction.id)
    setActionError('')
    try {
      await action()
    } catch (error) {
      setActionError(await writeError(error, fallback))
    } finally {
      setBusyId(null)
    }
  }

  // 지운 첨삭은 삭제된 항목 화면에서 복원할 수 있다.
  const remove = (correction: Correction) =>
    run(
      correction,
      async () => {
        await deleteCorrection(worksheetId, correction)
        setReview((prev) => prev && { ...prev, corrections: prev.corrections.filter((item) => item.id !== correction.id) })
        setSelectedId(null)
        void loadDeleted()
      },
      '첨삭을 삭제하지 못했어요.',
    )

  // 복원한 첨삭은 AI 첨삭 목록으로 돌아간다. 원래 순서(id 순)로 다시 끼워 넣는다.
  const restore = (correction: Correction) =>
    run(
      correction,
      async () => {
        const restored = await restoreCorrection(worksheetId, correction)
        // 복원 전에 보낸 삭제 목록 요청이 늦게 와서 복원한 항목을 되살리지 않게 그 응답을 버린다.
        deletedRequestRef.current += 1
        setDeleted((prev) => prev && prev.filter((item) => item.id !== correction.id))
        setReview(
          (prev) => prev && { ...prev, corrections: [...prev.corrections.filter((item) => item.id !== restored.id), restored].sort((a, b) => a.id - b.id) },
        )
      },
      '첨삭을 복원하지 못했어요.',
    )

  const selectComment = (comment: TeacherComment) => {
    const opening = selectedCommentId !== comment.id
    setSelectedCommentId(opening ? comment.id : null)
    if (opening) {
      setTab('manual')
      setSelectedId(null)
      setPageId(comment.pageId)
    }
  }

  const runComment = async (action: () => Promise<void>, fallback: string) => {
    setCommentBusy(true)
    setCommentError('')
    try {
      await action()
      return true
    } catch (error) {
      setCommentError(await writeError(error, fallback))
      return false
    } finally {
      setCommentBusy(false)
    }
  }

  // 도구를 켜면 수기 첨삭 탭으로 넘어가고, 골라 둔 영역의 모양도 그 도구로 바꾼다. null이면 손 모드로 돌아간다.
  // 도구 막대는 색(빨강·파랑)도 함께 넘겨, 첨삭 유형도 그 색으로 맞춘다.
  const changeTool = (next: CommentTool | null, nextKind?: CommentKind, source: 'toolbar' | 'panel' = 'toolbar') => {
    analytics.manual('tool_selected', { source, tab, next_tab: next ? 'manual' : tab, tool: next, kind: nextKind ?? kind })
    setTool(next)
    if (nextKind) setKind(nextKind)
    if (!next) return
    setTab('manual')
    setSelectedId(null)
    setDraft((prev) => prev && { ...prev, tool: next })
  }

  // 골라 둔 수기 첨삭 영역과 입력한 수정 제안을 버린다(취소 버튼, 사진 밖 클릭).
  const cancelDraft = (source: 'panel' | 'canvas') => {
    analytics.manual('cancelled', { source, tab, tool, kind })
    setDraft(null)
    setDraftText('')
    setCommentError('')
  }

  const saveComment = (content: string) =>
    runComment(async () => {
      if (!draft) return
      const { region } = draft
      const context = { source: 'panel' as const, tab, tool: draft.tool, kind }
      analytics.manual('save_requested', context)
      let saved: TeacherComment
      try {
        saved = await createComment(worksheetId, { pageId: region.pageId, highlightType: draft.tool, color: kind, regions: [region], content })
      } catch (error) {
        analytics.manual('save_failed', context)
        throw error
      }
      analytics.manual('saved', context)
      setReview((prev) => prev && { ...prev, comments: [...prev.comments, saved] })
      setDraft(null)
      // 다 쓴 도구는 끄고 손 모드로 돌아간다.
      setTool(null)
    }, '수기 첨삭을 저장하지 못했어요.')

  // AI 첨삭 표시를 옮기면 화면에 먼저 반영하고 저장한다. 실패하면 원래 자리로 돌린다.
  const moveAiMark = async (id: number, regions: Region[]) => {
    const correction = review?.corrections.find((item) => item.id === id)
    if (!correction) return
    replace({ ...correction, regions })
    setActionError('')
    try {
      replace(await moveCorrection(worksheetId, correction, regions))
    } catch (error) {
      replace(correction)
      setActionError(await writeError(error, '첨삭 위치를 저장하지 못했어요.'))
    }
  }

  // 수기 첨삭은 저장 뒤 위치를 바꿀 수 없어서(API), 새 자리에 다시 저장하고 원래 것을 지운다.
  const moveCommentMark = (id: number, regions: Region[]) => {
    const comment = review?.comments.find((item) => item.id === id)
    // 임시 저장·완료 중에는 옮기지 않는다(완료와 겹치면 옛 표시가 지워지지 않고 남는다).
    if (!comment || saving !== null) return
    const swap = (from: TeacherComment, to: TeacherComment) =>
      setReview((prev) => prev && { ...prev, comments: prev.comments.map((item) => (item.id === from.id ? to : item)) })
    swap(comment, { ...comment, regions })
    void runComment(async () => {
      let saved: TeacherComment
      try {
        saved = await createComment(worksheetId, { ...comment, regions })
      } catch (error) {
        swap({ ...comment, regions }, comment)
        throw error
      }
      swap({ ...comment, regions }, saved)
      if (selectedCommentId === comment.id) setSelectedCommentId(saved.id)
      // 다시 저장하면 ID가 바뀌므로, 옮겨 둔 메모 자리를 새 ID로 넘긴다.
      setNotePositions((prev) => {
        const { [`comment-${comment.id}`]: position, ...rest } = prev
        return position ? { ...rest, [`comment-${saved.id}`]: position } : prev
      })
      try {
        await deleteComment(worksheetId, comment)
      } catch (error) {
        // 원래 것이 서버에 남았으니 목록에도 다시 보여준다.
        setReview((prev) => prev && { ...prev, comments: [...prev.comments, comment] })
        throw error
      }
    }, '수기 첨삭 위치를 옮기지 못했어요.')
  }

  const removeComment = (comment: TeacherComment) =>
    runComment(async () => {
      await deleteComment(worksheetId, comment)
      setReview((prev) => prev && { ...prev, comments: prev.comments.filter((item) => item.id !== comment.id) })
      setSelectedCommentId(null)
    }, '수기 첨삭을 삭제하지 못했어요.')

  useEffect(() => {
    if (pdf.status !== 'building' || !review || !exportRef.current) return
    let active = true
    buildPdf(exportRef.current, review.pages.length)
      .then((blob) => {
        if (!active) return
        setPdf({ status: 'ready', blob })
        if (wantPdfRef.current) downloadPdf(blob, meta.title || review.fileName)
      })
      .catch((error: unknown) => {
        if (!active) return
        const message = errorMessage(error, 'PDF를 만들지 못했어요. 다시 시도해 주세요.')
        setPdf({ status: 'error', message, needsReload: error instanceof PdfLibraryLoadError })
      })
      .finally(() => {
        if (!active) return
        wantPdfRef.current = false
        setWaitingPdf(false)
      })
    return () => {
      active = false
    }
  }, [pdf.status, review, meta.title])

  // 임시 저장·첨삭 완료 요청 중인지와 실패 문구
  const [saving, setSaving] = useState<'draft' | 'complete' | null>(null)
  const [saveError, setSaveError] = useState('')
  // 임시 저장에 성공하면 잠깐 "임시 저장했어요"를 보여준다. 화면은 그대로 둔다.
  const [draftSaved, setDraftSaved] = useState(false)
  // 사진에서 수기 첨삭 선을 긋거나 옮기면 올려서, 수정 제안 입력칸에 커서를 보낸다.
  const [commentFocus, setCommentFocus] = useState(0)
  // 입력 중인 수기 첨삭 수정 제안(사진 위 미리보기용)
  const [draftText, setDraftText] = useState('')
  useEffect(() => {
    if (!draftSaved) return
    const timer = setTimeout(() => setDraftSaved(false), 3000)
    return () => clearTimeout(timer)
  }, [draftSaved])
  const saveFailed = async (error: unknown, fallback: string) =>
    setSaveError(isMissingInfo(error) ? MISSING_INFO_MESSAGE : await writeError(error, fallback))

  const saveAsDraft = async () => {
    if (!review) return
    setSaving('draft')
    setSaveError('')
    setDraftSaved(false)
    try {
      const etag = await saveDraft(worksheetId)
      setReview((prev) => prev && { ...prev, saveStatus: 'TEMP_SAVED', worksheetEtag: etag ?? prev.worksheetEtag })
      invalidateWorksheetQueries()
      analytics.record('Correction Review Draft Saved')
      setDraftSaved(true)
    } catch (error) {
      await saveFailed(error, '임시 저장하지 못했어요.')
    } finally {
      setSaving(null)
    }
  }

  // 같은 내용인지 비교할 때 쓰는 검토 스냅샷 지문: 첨삭·수기 첨삭의 ID와 ETag
  const snapshotKey = (target: Review) =>
    [...target.corrections.map((item) => `c${item.id}:${item.etag}`), ...target.comments.map((item) => `m${item.id}:${item.etag}`)].sort().join('|')

  const complete = async () => {
    if (!review) return
    // 작성 중인(저장 전) 수기 첨삭은 최종본에 들어가지 않으므로, 먼저 저장하거나 취소하게 한다.
    if (draft || draftText.trim()) {
      setSaveError('작성 중인 수기 첨삭이 있어요. 저장하거나 취소한 뒤 첨삭 완료를 눌러 주세요.')
      return
    }
    setSaving('complete')
    setSaveError('')
    try {
      // 완료 직전에 최신 검토 내용을 받아, 화면에서 본 것과 다르면 완료하지 않고 최신 내용을 보여준 뒤 다시 확인받는다.
      // 같으면 그 스냅샷의 학습지 ETag로 완료해, 그 사이 다른 곳에서 바뀌면 서버가 막게 한다(내가 고친 것은 ID·ETag를 바로 반영하므로 같다고 본다).
      const latest = await getReview(worksheetId)
      if (snapshotKey(latest) !== snapshotKey(review)) {
        setReview((prev) => prev && { ...latest, pages: prev.pages })
        void loadDeleted()
        setSaveError('다른 곳에서 바뀐 내용이 있어 최신 내용으로 다시 불러왔어요. 확인한 뒤 다시 첨삭 완료를 눌러 주세요.')
        return
      }
      const etag = await completeWorksheet(worksheetId, latest.worksheetEtag)
      setReview((prev) => prev && { ...prev, saveStatus: 'COMPLETED', worksheetEtag: etag ?? prev.worksheetEtag })
      invalidateWorksheetQueries()
      setSelectedId(null)
      setTool(null)
      setDraft(null)
      analytics.view('completion_shown')
      setCompleteOpen(true)
      // 모달을 보는 동안 PDF를 미리 만든다.
      wantPdfRef.current = false
      setWaitingPdf(false)
      startPdf()
    } catch (error) {
      await saveFailed(error, '첨삭을 완료하지 못했어요.')
    } finally {
      setSaving(null)
    }
  }

  const startPdf = () => setPdf({ status: 'building' })
  const savePdf = () => {
    if (!review) return
    analytics.record('Correction PDF Download Requested')
    if (pdf.status === 'ready') {
      downloadPdf(pdf.blob, meta.title || review.fileName)
      return
    }
    // 만드는 중이면 끝나는 대로 받고, 실패했거나 아직 시작 전이면 다시 만든다.
    wantPdfRef.current = true
    setWaitingPdf(true)
    if (pdf.status !== 'building') startPdf()
  }

  if (!review || pageId === null) {
    const message = validId ? loadError : '학습지를 찾을 수 없어요.'
    return (
      <CorrectionLayout step={4}>
        <div role={message ? 'alert' : 'status'} className={`grid place-items-center rounded-ds-large bg-background-neutral-weak text-body1-medium text-text-neutral-muted ${WORKSPACE_HEIGHT_CLASS}`}>
          {message || '첨삭 결과를 불러오고 있어요...'}
        </div>
      </CorrectionLayout>
    )
  }
  // 최종 저장한 학습지는 보기만 한다(서버가 모든 수정을 409로 막는다).
  const readOnly = review.saveStatus === 'COMPLETED'
  const pdfError = pdf.status === 'error' && !waitingPdf ? pdf : null


  return (
    <CorrectionLayout step={4}>
      <div className={`flex gap-ds-24 ${WORKSPACE_HEIGHT_CLASS}`}>
        <ReviewCanvas
          title={meta.title || review.fileName}
          student={meta.studentName}
          pages={review.pages}
          imageUrls={imageUrls}
          imageErrors={imageErrors}
          onRetryImage={retryImage}
          pageId={pageId}
          onPageChange={setPageId}
          corrections={review.corrections}
          selectedId={selectedId}
          onSelect={(id) => {
            const correction = review.corrections.find((item) => item.id === id)
            if (correction) {
              setTab('ai')
              setShowDeleted(false)
              // 사진에서 AI 첨삭 표시를 눌러 AI 탭으로 넘어갈 때도 수기 첨삭 선택을 푼다.
              setSelectedCommentId(null)
              select(correction)
            }
          }}
          comments={review.comments}
          selectedCommentId={selectedCommentId}
          onSelectComment={(id) => {
            const comment = review.comments.find((item) => item.id === id)
            if (comment) selectComment(comment)
          }}
          onMoveCorrection={(id, regions) => void moveAiMark(id, regions)}
          onMoveComment={moveCommentMark}
          tool={readOnly ? null : tool}
          onToolChange={changeTool}
          readOnly={readOnly}
          kind={kind}
          draft={draft}
          onDraw={(region) => {
            if (!tool) return
            analytics.manual('region_selected', { source: 'canvas', tab, tool, kind })
            setDraft({ region, tool })
            setCommentFocus((count) => count + 1)
          }}
          onBackgroundClick={() => {
            // 사진 밖을 누르면 작성 중인 수기 첨삭은 취소 버튼처럼 버리고, 도구를 꺼 기본 커서(손 모드)로 돌아간다.
            if (draft) cancelDraft('canvas')
            if (tool) setTool(null)
            // 골라 둔 첨삭이 있으면 선택을 풀어, 나머지 표시가 연해진 상태도 원래대로 돌린다.
            setSelectedId(null)
            setSelectedCommentId(null)
          }}
          draftText={draftText}
          onDraftMove={(region) => {
            setDraft((prev) => prev && { ...prev, region })
            setCommentFocus((count) => count + 1)
          }}
          notePositions={notePositions}
          onNoteMove={(key, position) => setNotePositions((prev) => ({ ...prev, [key]: position }))}
        />

        <aside aria-label="첨삭 목록" className={`flex shrink-0 flex-col pl-ds-24 ${SIDE_PANEL_WIDTH_CLASS}`}>
          <div role="tablist" aria-label="첨삭 종류" className="flex">
            {(['ai', 'manual'] as const).map((item) => (
              <button
                key={item}
                type="button"
                role="tab"
                aria-selected={tab === item}
                onClick={() => {
                  analytics.manual('tab_selected', { source: 'tabs', tab, next_tab: item, tool, kind })
                  setTab(item)
                  setShowDeleted(false)
                  // AI 첨삭 탭으로 가면 표시 도구를 끄고, 골라 둔 수기 첨삭 선택도 푼다(사진 위 다른 표시가 연하게 남지 않게).
                  if (item === 'ai') {
                    setTool(null)
                    setSelectedCommentId(null)
                  }
                  else {
                    // 수기 첨삭 탭으로 가면 펼쳐 둔 AI 첨삭 카드를 접는다.
                    setSelectedId(null)
                    // 수기 첨삭 탭을 열면 기본 도구(밑줄)를 켜서 바로 끌어 고를 수 있게 한다.
                    if (!tool) setTool('UNDERLINE')
                  }
                }}
                className={`h-ds-48 flex-1 border-solid ${
                  tab === item ? 'border-b-2 border-border-neutral-strong text-label2-semibold text-text-neutral-default' : 'border-b border-border-neutral-disabled text-label2-medium text-text-neutral-muted hover:text-text-neutral-default'
                }`}
              >
                {item === 'ai' ? 'AI 첨삭' : '수기 첨삭'}
              </button>
            ))}
          </div>

          {/* 탭 아래 내용만 스크롤되고, 임시 저장·첨삭 완료는 아래에 고정된다. */}
          <div className="relative min-h-0 flex-1 overflow-y-auto pt-ds-24 pb-ds-16">
            {tab === 'manual' ? (
              <ManualCommentPanel
                tool={tool}
                onToolChange={(next) => changeTool(next, undefined, 'panel')}
                kind={kind}
                onKindChange={(next) => {
                  analytics.manual('kind_selected', { source: 'panel', tab, tool, kind: next })
                  setKind(next)
                }}
                hasRegion={draft !== null}
                onSave={saveComment}
                onCancel={() => cancelDraft('panel')}
                comments={review.comments}
                selectedCommentId={selectedCommentId}
                onSelectComment={(id) => {
                  const comment = review.comments.find((item) => item.id === id)
                  if (comment) selectComment(comment)
                }}
                onDeleteComment={removeComment}
                focusSignal={commentFocus}
                content={draftText}
                onContentChange={setDraftText}
                readOnly={readOnly}
                busy={commentBusy || saving !== null}
                error={commentError}
              />
            ) : showDeleted && !readOnly ? (
              <DeletedCorrectionsPanel
                corrections={deleted}
                loadError={deletedError}
                actionError={actionError}
                busyId={busyId}
                onBack={() => {
                  setShowDeleted(false)
                  setActionError('')
                }}
                onRestore={restore}
              />
            ) : (
              <div className="flex flex-col gap-ds-16">
                <div className="flex flex-col gap-ds-12">
                  <div className="flex items-center justify-between gap-ds-12">
                    <h2 className="flex items-center gap-ds-12 text-h3">
                      <span className="text-text-neutral-default">AI 첨삭</span>
                      <span className="text-text-neutral-muted">{review.corrections.length}개</span>
                    </h2>
                    {/* 첨삭 완료한 학습지는 복원할 수 없으니 삭제된 항목을 보여주지 않는다. */}
                    {!readOnly && (
                      <button
                        type="button"
                        onClick={() => {
                          setShowDeleted(true)
                          setSelectedId(null)
                          setActionError('')
                          // 다른 곳에서 지웠을 수도 있어 열 때마다 새로 받는다.
                          void loadDeleted()
                        }}
                        className="flex items-center gap-ds-4 rounded-ds-small px-ds-12 py-[6px] text-label2-semibold text-text-neutral-subtle hover:bg-background-neutral-weak"
                      >
                        삭제된 항목 {deleted?.length ?? ''}
                        <span aria-hidden="true" className="flex size-ds-16 items-center justify-center">
                          <img src={chevronIcon} alt="" width={11.75} height={6.5} className="-rotate-90" />
                        </span>
                      </button>
                    )}
                  </div>
                  <div className="flex items-center gap-ds-12 text-label3-semibold">
                    <span className="flex items-center gap-ds-4 text-text-accent-red">
                      <span className="flex size-ds-16 items-center justify-center">
                        <img src={correctionIcon} alt="" width={13.2} height={12} />
                      </span>
                      오류 수정
                    </span>
                    <span className="flex items-center gap-ds-4 text-text-brand-strong">
                      <img src={suggestionIcon} alt="" width={16} height={16} />
                      개선 제안
                    </span>
                  </div>
                </div>
                {actionError && (
                  <p role="alert" className="text-body2-regular text-text-accent-red">
                    {actionError}
                  </p>
                )}
                <ul className="flex flex-col gap-ds-10">
                  {review.corrections.map((correction) => (
                    <li key={correction.id}>
                      <CorrectionCard
                        correction={correction}
                        expanded={correction.id === selectedId}
                        dimmed={selectedId !== null && correction.id !== selectedId}
                        busy={busyId === correction.id}
                        onToggle={() => select(correction)}
                        onDelete={() => remove(correction)}
                        readOnly={readOnly}
                      />
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div className="flex shrink-0 flex-col gap-ds-8 pt-ds-12">
            {saveError && (
              <p role="alert" className="text-right text-body2-regular text-text-accent-red">
                {saveError}
              </p>
            )}
            {/* 완료 모달을 닫았거나 완료된 학습지를 다시 열었을 때는 여기서 PDF 실패를 알린다. */}
            {readOnly && !completeOpen && pdfError && (
              pdfError.needsReload ? (
                <PdfReloadNotice className="items-end text-right" />
              ) : (
                <p role="alert" className="text-right text-body2-regular text-text-accent-red">
                  {pdfError.message}
                </p>
              )
            )}
            {readOnly ? (
              <div className="flex items-center justify-end gap-ds-8">
                <p className="text-body2-regular text-text-neutral-muted">최종 저장된 첨삭이에요.</p>
                <ActionButton size="md" variant="secondary" onClick={savePdf} disabled={waitingPdf}>
                  PDF 저장
                </ActionButton>
              </div>
            ) : (
              <div className="flex items-center justify-end gap-ds-8">
                {draftSaved && (
                  <p role="status" className="text-body2-regular text-text-neutral-muted">
                    임시 저장했어요
                  </p>
                )}
                <ActionButton size="md" variant="secondary" disabled={saving !== null} onClick={() => void saveAsDraft()}>
                  {saving === 'draft' ? '저장 중…' : '임시 저장'}
                </ActionButton>
                {/* 수기·AI 첨삭 저장이 진행 중이면 완료를 막는다(이동 중 완료되면 옛 표시와 새 표시가 함께 남을 수 있다). */}
                <ActionButton size="md" disabled={saving !== null || commentBusy || busyId !== null} onClick={() => void complete()}>
                  {saving === 'complete' ? '완료 중…' : '첨삭 완료'}
                </ActionButton>
              </div>
            )}
          </div>
        </aside>
      </div>

      <CompleteModal
        open={completeOpen}
        title={meta.title || review.fileName}
          student={meta.studentName}
        onClose={() => setCompleteOpen(false)}
        onStartNew={() => navigate('/corrections')}
        onGoHome={() => navigate('/main')}
        onSavePdf={savePdf}
        savingPdf={waitingPdf}
        pdfError={pdfError?.message ?? ''}
        pdfNeedsReload={pdfError?.needsReload ?? false}
      />

      {/* PDF용: 화면 밖에 페이지마다 선택·도구 없이 첨삭 표시만 그린 학습지. 화면에 보이는 것과 같은 그리기 코드를 쓴다. */}
      {pdf.status === 'building' && (
        <div ref={exportRef} aria-hidden="true" className="pointer-events-none fixed top-0 -left-[10000px] w-[1000px]">
          {review.pages.map((item) => (
            <div key={item.id} className="flex h-[1300px]">
              <ReviewCanvas
                title={meta.title || review.fileName}
          student={meta.studentName}
                pages={review.pages}
                imageUrls={imageUrls}
                imageErrors={{}}
                onRetryImage={() => {}}
                pageId={item.id}
                onPageChange={() => {}}
                corrections={review.corrections}
                selectedId={null}
                onSelect={() => {}}
                onMoveCorrection={() => {}}
                comments={review.comments}
                selectedCommentId={null}
                onSelectComment={() => {}}
                onMoveComment={() => {}}
                tool={null}
                onToolChange={() => {}}
                kind={kind}
                draft={null}
                onDraw={() => {}}
                notePositions={notePositions}
                onNoteMove={() => {}}
              />
            </div>
          ))}
        </div>
      )}
    </CorrectionLayout>
  )
}
