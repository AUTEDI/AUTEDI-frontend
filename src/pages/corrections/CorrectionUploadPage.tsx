import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { createGeneration } from '../../apis/generations'
import { invalidateWorksheetQueries } from '../../queries/invalidate'
import { createWorksheet, getWorksheetFile, saveWorksheetSettings, setWorksheetStudent, type CorrectionArea } from '../../apis/worksheets'
import closeIcon from '../../assets/design-system/icon-close-brand.svg'
import infoIcon from '../../assets/design-system/icon-info-brand.svg'
import ActionButton from '../../components/common/ActionButton'
import { photoError } from '../../utils/photo'
import { saveWorksheetMeta } from '../../utils/worksheetMeta'
import { rememberUploadedFiles } from './pageImages'
import SegmentedControl from '../../components/common/SegmentedControl'
import TextField from '../../components/common/TextField'
import CorrectionLayout from './components/CorrectionLayout'
import { FIELD_LABEL_WIDTH_CLASS, FIELD_SLOT_CLASS, SIDE_PANEL_WIDTH_CLASS, WORKSPACE_HEIGHT_CLASS } from './components/correctionSizes'
import FileDropzone from './components/FileDropzone'
import FilePreviewPanel, { type PreviewPage } from './components/FilePreviewPanel'
import GenerationProgress, { type GenerationJob } from './components/GenerationProgress'
import QrUploadModal from './components/QrUploadModal'
import StudentSearchField, { type StudentOption } from './components/StudentSearchField'
import { trackEvent } from '../../analytics/client'
import { createCorrectionFlow } from '../../analytics/correctionFlow'

type Level = 'standard' | 'advanced'

const AREAS = [
  { id: 'grammar', area: 'GRAMMAR_SPELLING', label: '문법 및 철자' },
  { id: 'vocabulary', area: 'VOCABULARY_EXPRESSION', label: '어휘 및 표현' },
  { id: 'structure', area: 'SENTENCE_STRUCTURE', label: '문장 구성' },
  { id: 'content', area: 'CONTENT_SUMMARY', label: '내용 및 요약' },
] as const satisfies readonly { id: string; area: CorrectionArea; label: string }[]

type AreaId = (typeof AREAS)[number]['id']
type Levels = Record<AreaId, Level>

const DEFAULT_LEVELS: Levels = { grammar: 'standard', vocabulary: 'standard', structure: 'standard', content: 'standard' }
// 마지막으로 고른 첨삭 영역 설정을 다음 첨삭에 다시 적용한다.
const LEVELS_KEY = 'autedi.correctionLevels'
// 첨삭 강도 안내를 닫았는지. 한 번 닫으면 이 브라우저에서는 다시 보여주지 않는다.
const LEVEL_TIP_KEY = 'autedi.levelTipDismissed'
const REQUIRED_MESSAGE = '필수 입력란입니다.'

function loadTipDismissed() {
  try {
    return localStorage.getItem(LEVEL_TIP_KEY) === 'true'
  } catch {
    return false
  }
}

function loadLevels(): Levels {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(LEVELS_KEY) ?? 'null')
    if (typeof saved !== 'object' || saved === null) return DEFAULT_LEVELS
    const levels = { ...DEFAULT_LEVELS }
    for (const { id } of AREAS) {
      const value = (saved as Record<string, unknown>)[id]
      if (value === 'standard' || value === 'advanced') levels[id] = value
    }
    return levels
  } catch {
    return DEFAULT_LEVELS
  }
}

/** 올릴 파일과, 휴대폰이 이미 만든 학습지라면 그 ID */
type UploadPage = PreviewPage & { file: File; worksheetId?: number }

/** 페이지 목록 하나를 학습지로 올리는 작업 */
type Upload = { pages: UploadPage[]; worksheetId: Promise<number>; controller: AbortController; failed: boolean }

const UPLOAD_DELAY_MS = 800

// shortcut: 페이지가 바뀌어 버린 이전 업로드는 서버에 임시(DRAFT) 학습지로 남는다, 학습지 삭제 API가 생기면 지운다.
function startUpload(pages: UploadPage[]): Upload {
  const controller = new AbortController()
  // 휴대폰 사진 한 장뿐이면 휴대폰이 이미 만든 학습지를 쓰고, 노트북 사진이 섞이면 전부 새 학습지로 올린다.
  const phoneWorksheetId = pages.length === 1 ? pages[0].worksheetId : undefined
  const worksheetId =
    phoneWorksheetId !== undefined ? Promise.resolve(phoneWorksheetId)
    : createWorksheet(pages.map((page) => page.file), controller.signal)
  const upload: Upload = { pages, worksheetId, controller, failed: false }
  // 미리 올리기 실패는 확인을 누를 때 다시 올리며 알리므로 여기서는 표시만 해 둔다.
  worksheetId.catch(() => {
    upload.failed = true
  })
  return upload
}

/** AI 첨삭 1~3단계: 학습지 사진을 올리고(1) 확인한 뒤(2) 첨삭 생성을 기다린다(3). 파일 정보와 첨삭 영역도 여기서 정한다. */
export default function CorrectionUploadPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const candidate = (location.state as { student?: { id?: unknown; name?: unknown } } | null)?.student
  const selectedStudent = typeof candidate?.id === 'string' && /^[1-9]\d*$/.test(candidate.id) && Number.isSafeInteger(Number(candidate.id)) && typeof candidate.name === 'string'
    ? { id: candidate.id, name: candidate.name } : null
  const [analytics] = useState(() => createCorrectionFlow(trackEvent))
  const [title, setTitle] = useState('')
  // 학생 상세에서 시작한 첨삭은 그 학생을 미리 고른 상태로 연다.
  const [student, setStudent] = useState<StudentOption | null>(() =>
    selectedStudent ? { ...selectedStudent, grade: '', className: '' } : null,
  )
  // 확인을 눌렀을 때 제목·학생이 비어 있었으면 그 칸에 필수 안내를 띄운다.
  const [showRequired, setShowRequired] = useState(false)
  const [tipDismissed, setTipDismissed] = useState(loadTipDismissed)
  // 라우트의 학생(학생 상세에서 시작)이 바뀔 때만 선택을 갱신하고, 그 외에는 직접 고른 학생을 유지한다.
  const routeStudentId = selectedStudent?.id ?? ''
  const [previousRouteStudentId, setPreviousRouteStudentId] = useState(routeStudentId)
  if (previousRouteStudentId !== routeStudentId) {
    setPreviousRouteStudentId(routeStudentId)
    setStudent(selectedStudent ? { ...selectedStudent, grade: '', className: '' } : null)
  }
  const [levels, setLevels] = useState(loadLevels)
  const [qrOpen, setQrOpen] = useState(false)
  const [pages, setPages] = useState<UploadPage[]>([])
  const [uploadError, setUploadError] = useState('')
  // 확인(업로드·설정 저장) 실패. 재업로드 버튼이 파일을 새로 고르지 않고 같은 페이지로 다시 시도한다.
  const [confirmError, setConfirmError] = useState('')
  const [receivingPhone, setReceivingPhone] = useState(false)
  // 확인을 누르면 바로 3단계(AI 첨삭 중) 화면으로 넘어간다. 생성 요청이 접수되기 전에는 'preparing'이다.
  const [generating, setGenerating] = useState<GenerationJob | 'preparing' | null>(null)
  const uploadRef = useRef<Upload | null>(null)
  const confirmAbortRef = useRef<AbortController | null>(null)

  useEffect(() => {
    analytics.view(generating ? 'generation' : pages.length > 0 ? 'settings' : 'upload')
  }, [analytics, generating, pages.length])

  // 화면을 떠날 때 미리보기용 주소를 해제하고 올리던 학습지는 멈춘다.
  const pagesRef = useRef(pages)
  useEffect(() => {
    pagesRef.current = pages
  }, [pages])
  useEffect(
    () => () => {
      pagesRef.current.forEach((page) => URL.revokeObjectURL(page.url))
      uploadRef.current?.controller.abort()
      confirmAbortRef.current?.abort()
    },
    [],
  )

  // 사진을 고르면 확인을 누르기 전부터 미리 올린다. 이미 만든 학습지에 사진을 덧붙이는 API가 없어,
  // 페이지가 바뀌면 바뀐 목록 전체로 다시 올린다. 연달아 바뀔 때마다 올리지 않도록 잠시 기다린다.
  useEffect(() => {
    if (pages.length === 0) {
      uploadRef.current?.controller.abort()
      uploadRef.current = null
      return
    }
    const timer = setTimeout(() => {
      if (uploadRef.current?.pages === pages) return
      uploadRef.current?.controller.abort()
      uploadRef.current = startUpload(pages)
    }, UPLOAD_DELAY_MS)
    return () => clearTimeout(timer)
  }, [pages])

  const addFiles = (files: File[]) => {
    // 끌어다 놓기는 파일 선택 창의 형식 제한을 거치지 않으므로 여기서 형식·용량을 다시 본다.
    setConfirmError('')
    const error = files.map(photoError).find(Boolean)
    if (error) {
      analytics.record('Correction Files Rejected', { source: 'local', file_count: files.length })
      setUploadError(error)
      return
    }
    setUploadError('')
    if (files.length) analytics.record('Correction Files Added', { source: 'local', file_count: files.length })
    setPages((prev) => [
      ...prev,
      ...files.map((file) => ({ id: crypto.randomUUID(), name: file.name, url: URL.createObjectURL(file), file })),
    ])
  }
  // 휴대폰이 QR로 사진을 올리면 새 학습지가 생기고, 그 사진을 불러와 확인 단계에 붙인다.
  const addPhoneUpload = async (worksheetId: number) => {
    setQrOpen(false)
    // 사진을 받는 동안 빈 화면 대신 올리는 중 안내를 보여준다.
    setReceivingPhone(true)
    try {
      const file = await getWorksheetFile(worksheetId)
      analytics.record('Correction Files Added', { source: 'qr', file_count: 1 })
      setPages((prev) => [
        ...prev,
        { id: `worksheet-${worksheetId}`, name: '휴대폰 사진', url: URL.createObjectURL(file), file, worksheetId },
      ])
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : '휴대폰에서 올린 사진을 불러오지 못했어요.')
    } finally {
      setReceivingPhone(false)
    }
  }
  // 확인: 바로 AI 첨삭 중 화면으로 넘어가고, 미리 올리던 학습지를 기다린 뒤 설정을 저장하고 생성을 요청한다.
  const confirm = async () => {
    if (!title.trim() || !student) {
      setShowRequired(true)
      return
    }
    const chosenStudent = student
    analytics.record('Correction Generation Requested', { file_count: pages.length })
    let preparationStage = 'upload'
    const controller = new AbortController()
    confirmAbortRef.current = controller
    setConfirmError('')
    setGenerating('preparing')
    try {
      let upload = uploadRef.current
      // 아직 안 올렸거나(대기 중), 목록이 바뀌었거나, 미리 올리기가 실패했으면 지금 올린다.
      if (!upload || upload.pages !== pages || upload.failed) {
        upload?.controller.abort()
        upload = startUpload(pages)
        uploadRef.current = upload
      }
      const worksheetId = await upload.worksheetId
      rememberUploadedFiles(worksheetId, upload.pages.map((page) => page.file))
      if (controller.signal.aborted) return
      preparationStage = 'metadata'
      await setWorksheetStudent(worksheetId, Number(chosenStudent.id), title.trim().slice(0, 255), controller.signal)
      if (controller.signal.aborted) return
      // 검토 화면이 바로 쓰도록 이 브라우저에도 남긴다.
      saveWorksheetMeta(worksheetId, { title: title.trim(), studentName: chosenStudent.name })
      preparationStage = 'settings'
      await saveWorksheetSettings(
        worksheetId,
        AREAS.map(({ id: key, area }) => ({ area, level: levels[key] === 'advanced' ? 'ADVANCED' : 'STANDARD' })),
        controller.signal,
      )
      if (controller.signal.aborted) return
      preparationStage = 'generation_request'
      const generation = await createGeneration(worksheetId, crypto.randomUUID(), controller.signal)
      // 새 학습지가 홈·첨삭 이력·학생 첨삭 기록에 바로 보이도록 해당 캐시를 새로 받게 한다.
      invalidateWorksheetQueries()
      if (!controller.signal.aborted) {
        analytics.record('Correction Settings Applied', { ...levels })
        setGenerating({ worksheetId, generation })
      }
    } catch (error) {
      if (controller.signal.aborted) return
      analytics.record('Correction Preparation Failed', { stage: preparationStage })
      setGenerating(null)
      setConfirmError(error instanceof Error ? error.message : '학습지를 올리지 못했어요. 다시 시도해 주세요.')
    }
  }
  const removePage = (id: string) =>
    setPages((prev) => {
      const page = prev.find((item) => item.id === id)
      if (page) URL.revokeObjectURL(page.url)
      return prev.filter((item) => item.id !== id)
    })
  const clearPages = () => {
    setConfirmError('')
    setPages((prev) => {
      prev.forEach((page) => URL.revokeObjectURL(page.url))
      return []
    })
  }
  /** 생성 화면을 닫고 사진을 올린 화면으로 돌아간다. 올린 사진은 그대로 둔다. */
  const leaveGeneration = () => {
    confirmAbortRef.current?.abort()
    setGenerating(null)
    // 그만둔 학습지는 서버에서 생성이 계속되거나 끝난 상태라 제목·설정을 바꾸거나 다시 생성할 수 없다(WORKSHEET_002, GENERATION_001·002).
    // 그래서 그 학습지는 버리고, 다시 확인하면 같은 사진으로 새 학습지를 만든다. 휴대폰 사진도 그 학습지 대신 파일로 다시 올린다.
    // shortcut: 서버 생성 작업은 멈추지 않고, 버린 학습지는 서버에 미저장으로 남는다, 생성 취소 API가 생기면 그걸 불러 같은 학습지를 다시 쓴다.
    uploadRef.current = null
    setPages((prev) => prev.map((page) => ({ ...page, worksheetId: undefined })))
  }
  const reviewing = pages.length > 0

  return (
    <CorrectionLayout step={generating ? 3 : reviewing ? 2 : 1}>
      <div className={`flex gap-ds-24 ${WORKSPACE_HEIGHT_CLASS}`}>
        {generating ? (
          <GenerationProgress
            // 생성 요청이 접수되면 새 작업을 따라가도록 다시 그린다.
            key={generating === 'preparing' ? 'preparing' : generating.generation.id}
            className="min-w-px flex-1"
            job={generating === 'preparing' ? null : generating}
            // shortcut: 생성 작업을 멈추는 API가 없어 화면만 2단계로 돌아가고 서버 작업은 계속된다, 취소 API가 생기면 함께 부른다.
            onCancel={() => {
              analytics.record('Correction Generation Cancelled', { scope: 'screen' })
              leaveGeneration()
            }}
            onFailedCancel={() => {
              analytics.record('Correction Generation Cancelled', { scope: 'screen' })
              leaveGeneration()
              clearPages()
            }}
            onFailedRetry={leaveGeneration}
            onStatusChange={(status, stage) => analytics.record('Correction Generation Status Changed', { status, stage })}
            onSucceeded={(worksheetId) => navigate(`/corrections/review/${worksheetId}`, { state: { correctionFlowId: analytics.id } })}
          />
        ) : receivingPhone ? (
          <FileDropzone className="min-w-px flex-1" uploading onFilesSelected={addFiles} onQrUploadClick={() => setQrOpen(true)} />
        ) : confirmError ? (
          <FileDropzone
            className="min-w-px flex-1"
            error={confirmError}
            onDismissError={() => setConfirmError('')}
            onRetry={confirm}
            onFilesSelected={addFiles}
            onQrUploadClick={() => setQrOpen(true)}
          />
        ) : uploadError ? (
          <FileDropzone
            className="min-w-px flex-1"
            error={uploadError}
            onDismissError={() => setUploadError('')}
            onFilesSelected={addFiles}
            onQrUploadClick={() => setQrOpen(true)}
          />
        ) : reviewing ? (
          <FilePreviewPanel className="min-w-px flex-1" pages={pages} onAddFiles={addFiles} onQrUploadClick={() => setQrOpen(true)} onRemove={removePage} onClear={clearPages} />
        ) : (
          <FileDropzone className="min-w-px flex-1" onFilesSelected={addFiles} onQrUploadClick={() => setQrOpen(true)} />
        )}

        <aside aria-label="첨삭 설정" hidden={!!generating} className={`flex shrink-0 flex-col pl-ds-24 pt-ds-24 ${SIDE_PANEL_WIDTH_CLASS}`}>
          {/* 설정 내용만 스크롤되고, 취소·확인은 패널 맨 아래(왼쪽 사진 영역과 같은 높이)에 붙는다. */}
          <div className="flex min-h-0 flex-1 flex-col gap-ds-48 overflow-y-auto">
            <section className="flex flex-col gap-ds-24">
              <div className="flex flex-col gap-ds-4">
                <h2 className="text-h3 text-text-neutral-default">파일 설정</h2>
              </div>
              <div className="flex flex-col gap-ds-16">
                <div className="flex items-start gap-ds-8">
                  <span aria-hidden="true" className={`flex h-[clamp(36px,2.9167vw,52.5px)] shrink-0 items-center text-label2-semibold text-text-neutral-muted ${FIELD_LABEL_WIDTH_CLASS}`}>
                    파일 제목&nbsp;<span className="text-icon-accent-red">*</span>
                  </span>
                  <div className={FIELD_SLOT_CLASS}>
                    <TextField
                      fullWidth
                      label="파일 제목"
                      required
                      value={title}
                      onValueChange={setTitle}
                      error={showRequired && !title.trim() ? REQUIRED_MESSAGE : undefined}
                    />
                  </div>
                </div>
                <div className="flex items-start gap-ds-8">
                  <span aria-hidden="true" className={`flex h-ds-40 shrink-0 items-center text-label2-semibold text-text-neutral-muted ${FIELD_LABEL_WIDTH_CLASS}`}>
                    학생 선택&nbsp;<span className="text-icon-accent-red">*</span>
                  </span>
                  <div className={FIELD_SLOT_CLASS}>
                    <StudentSearchField
                      // 라우트 학생이 바뀌면 입력칸 글자도 새 학생 이름으로 다시 채운다.
                      key={routeStudentId}
                      label="학생 선택"
                      value={student}
                      onValueChange={setStudent}
                      error={showRequired && !student ? REQUIRED_MESSAGE : undefined}
                    />
                  </div>
                </div>
              </div>
            </section>

            <section className="flex flex-col gap-ds-12">
              <h2 className="text-h3 text-text-neutral-default">AI 첨삭 설정</h2>
              <div className="flex flex-col gap-ds-24">
                {!tipDismissed && (
                  <div className="flex flex-col gap-ds-4 rounded-ds-small bg-background-brand-weak px-ds-20 py-ds-16">
                    <div className="flex items-center justify-between gap-ds-8">
                      <p className="flex items-center gap-ds-8 text-label2-semibold text-text-brand-strong">
                        <span aria-hidden="true" className="flex size-ds-16 shrink-0 items-center justify-center">
                          <img src={infoIcon} alt="" width={13.25} height={13.25} />
                        </span>
                        학생 수준에 맞는 첨삭 강도를 설정해주세요.
                      </p>
                      <button
                        type="button"
                        aria-label="첨삭 강도 안내 닫기"
                        onClick={() => {
                          setTipDismissed(true)
                          try {
                            localStorage.setItem(LEVEL_TIP_KEY, 'true')
                          } catch {
                            // 저장할 수 없어도 이번 화면에서는 닫는다.
                          }
                        }}
                        className="flex size-ds-16 shrink-0 items-center justify-center rounded-ds-small hover:opacity-70"
                      >
                        <img src={closeIcon} alt="" width={10.25} height={10.25} />
                      </button>
                    </div>
                    <p className="text-caption text-text-neutral-muted">설정한 강도에 따라 AI의 첨삭 범위와 깊이가 달라져요.</p>
                  </div>
                )}
                <div className="flex flex-col gap-ds-16">
                  {AREAS.map((area) => (
                    <div key={area.id} className="flex items-center justify-between gap-ds-8">
                      <span aria-hidden="true" className="shrink-0 text-label2-semibold whitespace-nowrap text-text-neutral-default">
                        {area.label}
                      </span>
                      <div className={`flex justify-end ${FIELD_SLOT_CLASS}`}>
                        <SegmentedControl<Level>
                          fullWidth
                          label={`${area.label} 첨삭 정도`}
                          value={levels[area.id]}
                          onValueChange={(level) => {
                            if (level !== levels[area.id]) {
                              analytics.record('Correction Settings Changed', { area: area.area, previous_level: levels[area.id], level })
                            }
                            const next = { ...levels, [area.id]: level }
                            setLevels(next)
                            try {
                              localStorage.setItem(LEVELS_KEY, JSON.stringify(next))
                            } catch {
                              // 저장할 수 없어도 이번 화면에서는 고른 값을 쓴다.
                            }
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>

          </div>

          {reviewing && (
            <div className="flex shrink-0 items-center justify-end gap-ds-8 pt-ds-12">
              <ActionButton size="md" variant="secondary" onClick={clearPages}>
                취소
              </ActionButton>
              <ActionButton size="md" onClick={confirm}>
                확인
              </ActionButton>
            </div>
          )}
        </aside>
      </div>

      <QrUploadModal open={qrOpen} onClose={() => setQrOpen(false)} onUploaded={addPhoneUpload} />
    </CorrectionLayout>
  )
}
