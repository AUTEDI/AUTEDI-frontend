import { apiClient, ApiError, authHeader, request } from './client'

/** 학습지 페이지. width·height는 서버가 방향을 보정한 PNG의 픽셀 크기다. */
export type ReviewPage = { id: number; pageNumber: number; width: number; height: number }

/** 페이지 이미지 전체를 0~1로 본 영역 */
export type Region = { pageId: number; x: number; y: number; width: number; height: number }

export type FeedbackType = 'CORRECTION' | 'SUGGESTION'
/** REPLACE: 원문 교체 제안, GUIDANCE: 내용 보완 안내(원문을 바꾸지 않음), REVIEW: 교사 확인 필요 */
export type CorrectionAction = 'REPLACE' | 'GUIDANCE' | 'REVIEW'

export type Correction = {
  id: number
  etag: string | null
  /** GRAMMAR_SPELLING, VOCABULARY_EXPRESSION 등 첨삭 영역 코드 */
  area: string
  feedbackType: FeedbackType
  /** 학생이 쓴 원문 */
  originalText: string
  /** 추천 문장 */
  content: string
  /** 교사용 수정 이유 */
  explanation: string
  regions: Region[]
  isApplied: boolean
  /** 원문을 어떻게 고치는지. 삽입은 ∧, 삭제는 취소선으로 그린다. */
  edit: { operation: 'INSERT' | 'DELETE' | 'REPLACE' | 'RESTRUCTURE'; text: string; position: 'BEFORE' | 'AFTER' | null } | null
  /** 서버가 원문 위치를 확신하지 못한 첨삭 */
  locationUncertain: boolean
  action: CorrectionAction
  /** grammar, spelling 등 문제 종류 */
  issueKinds: string[]
  /** 서버 검증 경고나 위치 불확실성 때문에 한 번 더 봐야 하는 첨삭 */
  requiresReview: boolean
  warnings: { code: string; message: string }[]
  /** 선생님이 추천 문장을 고쳤는지 */
  editedByTeacher: boolean
  status: 'ACTIVE' | 'DELETED'
}

export type HighlightType = 'HIGHLIGHT' | 'UNDERLINE' | 'STRIKETHROUGH' | 'ARROW' | 'TEXTBOX' | 'CARET'
export type CommentColor = 'RED' | 'BLUE' | 'YELLOW' | 'GREEN'

/** 선생님이 직접 단 수기 첨삭 */
export type TeacherComment = {
  id: number
  etag: string | null
  pageId: number
  highlightType: HighlightType
  color: CommentColor
  regions: Region[]
  content: string
}

/** UNSAVED 저장 전, TEMP_SAVED 임시 저장, COMPLETED 최종 저장(이후 모든 수정이 막힌다) */
export type SaveStatus = 'UNSAVED' | 'TEMP_SAVED' | 'COMPLETED'

export type Review = {
  /** 학습지 제목(업로드 때 지정) */
  title: string
  fileName: string
  /** 학습지 ETag. 임시 저장·첨삭 완료·이어쓰기의 If-Match에 쓴다. */
  worksheetEtag: string | null
  saveStatus: SaveStatus
  pages: ReviewPage[]
  corrections: Correction[]
  comments: TeacherComment[]
}

const record = (value: unknown) => (typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {})
const text = (value: unknown) => (typeof value === 'string' ? value : '')
const EDIT_OPERATIONS: readonly string[] = ['INSERT', 'DELETE', 'REPLACE', 'RESTRUCTURE']

function toRegions(value: unknown): Region[] {
  if (!Array.isArray(value)) return []
  return value.map(record).filter((region): region is Region =>
    ['pageId', 'x', 'y', 'width', 'height'].every((key) => typeof region[key] === 'number'),
  )
}

function toCorrection(value: unknown): Correction | null {
  const item = record(value)
  if (typeof item.id !== 'number') return null
  const edit = record(item.edit)
  return {
    id: item.id,
    etag: typeof item.etag === 'string' ? item.etag : null,
    area: text(item.area),
    feedbackType: item.feedbackType === 'SUGGESTION' ? 'SUGGESTION' : 'CORRECTION',
    originalText: text(item.originalText),
    content: text(item.content),
    explanation: text(item.explanation),
    regions: toRegions(item.regions),
    isApplied: item.isApplied === true,
    edit:
      typeof edit.operation === 'string' && EDIT_OPERATIONS.includes(edit.operation)
        ? {
            operation: edit.operation as NonNullable<Correction['edit']>['operation'],
            text: text(edit.text),
            position: edit.position === 'BEFORE' || edit.position === 'AFTER' ? edit.position : null,
          }
        : null,
    locationUncertain: item.locationUncertain === true,
    action: item.action === 'GUIDANCE' || item.action === 'REVIEW' ? item.action : 'REPLACE',
    issueKinds: Array.isArray(item.issueKinds) ? item.issueKinds.filter((kind): kind is string => typeof kind === 'string') : [],
    requiresReview: item.requiresReview === true,
    warnings: (Array.isArray(item.warnings) ? item.warnings : []).map(record).map((warning) => ({ code: text(warning.code), message: text(warning.message) })),
    editedByTeacher: item.editedByTeacher === true,
    status: item.status === 'DELETED' ? 'DELETED' : 'ACTIVE',
  }
}

const HIGHLIGHT_TYPES: readonly string[] = ['HIGHLIGHT', 'UNDERLINE', 'STRIKETHROUGH', 'ARROW', 'TEXTBOX', 'CARET']
const COLORS: readonly string[] = ['RED', 'BLUE', 'YELLOW', 'GREEN']

function toComment(value: unknown): TeacherComment | null {
  const item = record(value)
  if (typeof item.id !== 'number' || typeof item.pageId !== 'number') return null
  return {
    id: item.id,
    etag: typeof item.etag === 'string' ? item.etag : null,
    pageId: item.pageId,
    highlightType: (typeof item.highlightType === 'string' && HIGHLIGHT_TYPES.includes(item.highlightType) ? item.highlightType : 'UNDERLINE') as HighlightType,
    color: (typeof item.color === 'string' && COLORS.includes(item.color) ? item.color : 'RED') as CommentColor,
    regions: toRegions(item.regions),
    content: text(item.content),
  }
}

function toReview(result: Record<string, unknown>): Review {
  const worksheet = record(result.worksheet)
  const pages = (Array.isArray(worksheet.pages) ? worksheet.pages : [])
    .map(record)
    .filter((page): page is ReviewPage => ['id', 'pageNumber', 'width', 'height'].every((key) => typeof page[key] === 'number'))
    .sort((a, b) => a.pageNumber - b.pageNumber)
  if (pages.length === 0) throw new ApiError('학습지 페이지를 찾을 수 없어요.')
  const corrections = (Array.isArray(result.corrections) ? result.corrections : [])
    .filter((item) => record(item).status !== 'DELETED')
    .map(toCorrection)
    .filter((item): item is Correction => item !== null)
  const comments = (Array.isArray(result.comments) ? result.comments : [])
    .map(toComment)
    .filter((item): item is TeacherComment => item !== null)
  const saveStatus = worksheet.saveStatus === 'TEMP_SAVED' || worksheet.saveStatus === 'COMPLETED' ? worksheet.saveStatus : 'UNSAVED'
  return {
    title: text(worksheet.title),
    fileName: text(record(worksheet.file).name),
    worksheetEtag: typeof worksheet.etag === 'string' ? worksheet.etag : null,
    saveStatus,
    pages,
    corrections,
    comments,
  }
}

/** 검토 화면에 필요한 학습지 정보·페이지·활성 첨삭을 한 번에 받는다. */
export async function getReview(worksheetId: number): Promise<Review> {
  const result = record(
    await request(
      { method: 'get', url: `/api/v1/worksheets/${worksheetId}/review`, headers: authHeader() },
      '첨삭 결과를 불러오지 못했어요. 다시 시도해 주세요.',
    ),
  )
  return toReview(result)
}

/** 마지막 저장본을 읽고, 학생 상세에서 요청하면 저장본의 학생 연결도 확인한다. */
export async function getSavedReview(worksheetId: number, signal?: AbortSignal, expectedStudentId?: string): Promise<Review> {
  const result = record(await request(
    { method: 'get', url: `/api/v1/worksheets/${worksheetId}/saved-result`, headers: authHeader(), signal },
    '저장된 첨삭 결과물을 불러오지 못했어요.',
  ))
  const review = record(result.review)
  if (expectedStudentId !== undefined) {
    const studentId = record(record(review.worksheet).student).studentId
    if (!Number.isSafeInteger(studentId) || String(studentId) !== expectedStudentId) {
      throw new ApiError('이 학생의 첨삭 결과물이 아니에요.', { status: 404 })
    }
  }
  return toReview(review)
}

/** 지금 학습지의 ETag. 첨삭을 고치면 학습지 ETag도 바뀔 수 있어 완료 직전에 새로 받는다. */
async function getWorksheetEtag(worksheetId: number): Promise<string | null> {
  const result = record(
    await request({ method: 'get', url: `/api/v1/worksheets/${worksheetId}`, headers: authHeader() }, '학습지 정보를 불러오지 못했어요.'),
  )
  return typeof result.etag === 'string' ? result.etag : null
}

/** 임시 저장·첨삭 완료 결과: 새 학습지 ETag */
const savedEtag = (value: unknown) => {
  const etag = record(value).etag
  return typeof etag === 'string' ? etag : null
}

/**
 * 지금 편집 상태를 임시 저장한다. 새 학습지 ETag를 돌려준다.
 * If-Match는 선택이라 보내지 않는다: 첨삭·수기 첨삭을 고치면 서버의 학습지 ETag도 바뀌는 것으로 보여,
 * 화면을 처음 열 때 받은 ETag를 보내면 혼자 작업해도 412(다른 곳에서 바뀜)가 날 수 있다.
 */
export async function saveDraft(worksheetId: number): Promise<string | null> {
  return savedEtag(
    await request(
      { method: 'post', url: `/api/v1/worksheets/${worksheetId}/save-draft`, headers: authHeader() },
      '임시 저장하지 못했어요. 다시 시도해 주세요.',
    ),
  )
}

/** 첨삭을 최종 저장한다. 이후 이 학습지는 고칠 수 없다. 정확한 현재 학습지 ETag가 필요해 직전에 새로 받는다. */
export async function completeWorksheet(worksheetId: number): Promise<string | null> {
  const etag = await getWorksheetEtag(worksheetId)
  return savedEtag(
    await request(
      {
        method: 'post',
        url: `/api/v1/worksheets/${worksheetId}/complete`,
        headers: { ...authHeader(), ...(etag ? { 'If-Match': etag } : {}) },
      },
      '첨삭을 완료하지 못했어요. 다시 시도해 주세요.',
    ),
  )
}

/** 마지막 임시 저장본으로 되돌려 이어서 고친다. 되돌린 검토 화면 데이터를 돌려준다. */
export async function resumeWorksheet(worksheetId: number, worksheetEtag: string): Promise<Review> {
  return toReview(record(
    await request(
      { method: 'post', url: `/api/v1/worksheets/${worksheetId}/resume`, headers: { ...authHeader(), 'If-Match': worksheetEtag } },
      '임시 저장본을 불러오지 못했어요. 다시 시도해 주세요.',
    ),
  ))
}

const IMAGE_TIMEOUT_MS = 60000

/** 페이지 이미지를 받아 화면에 걸 수 있는 주소(blob:)로 돌려준다. 다 쓰면 URL.revokeObjectURL로 해제한다. */
export async function getPageImageUrl(worksheetId: number, pageNumber: number): Promise<string> {
  try {
    const { data } = await apiClient.get<Blob>(`/api/v1/worksheets/${worksheetId}/pages/${pageNumber}/image`, {
      headers: authHeader(),
      responseType: 'blob',
      // 보정 PNG는 10MB 가까이 돼 기본 15초 안에 다 못 받을 수 있다.
      timeout: IMAGE_TIMEOUT_MS,
    })
    return URL.createObjectURL(data)
  } catch (error) {
    throw new ApiError('학습지 사진을 불러오지 못했어요.', { cause: error })
  }
}

const ifMatch = (item: { etag: string | null }) => (item.etag ? { 'If-Match': item.etag } : {})

/** 첨삭을 학생 리포트에 반영할지 정한다. 바뀐 첨삭(새 ETag 포함)을 돌려준다. */
export async function setCorrectionApplied(worksheetId: number, correction: Correction, applied: boolean): Promise<Correction> {
  const result = await request(
    {
      method: 'patch',
      url: `/api/v1/worksheets/${worksheetId}/corrections/${correction.id}/apply`,
      params: { applied },
      headers: { ...authHeader(), ...ifMatch(correction) },
    },
    '첨삭을 반영하지 못했어요. 다시 시도해 주세요.',
  )
  // 응답에 첨삭이 없으면 반영 여부만 바꾼다.
  return toCorrection(result) ?? { ...correction, isApplied: applied }
}

/** 선생님이 옮긴 첨삭 표시 위치를 저장한다. 바뀐 첨삭(새 ETag 포함)을 돌려준다. */
export async function moveCorrection(worksheetId: number, correction: Correction, regions: Region[]): Promise<Correction> {
  const result = await request(
    {
      method: 'patch',
      url: `/api/v1/worksheets/${worksheetId}/corrections/${correction.id}`,
      data: { regions },
      headers: { ...authHeader(), ...ifMatch(correction) },
    },
    '첨삭 위치를 저장하지 못했어요. 다시 시도해 주세요.',
  )
  return toCorrection(result) ?? { ...correction, regions }
}

/** 첨삭을 지운다. 서버에서는 복원할 수 있는 삭제 상태가 된다. */
export async function deleteCorrection(worksheetId: number, correction: Correction): Promise<void> {
  await request(
    {
      method: 'delete',
      url: `/api/v1/worksheets/${worksheetId}/corrections/${correction.id}`,
      headers: { ...authHeader(), ...ifMatch(correction) },
    },
    '첨삭을 삭제하지 못했어요. 다시 시도해 주세요.',
  )
}

/** 삭제한 AI 첨삭 목록. 검토 화면 조회에는 활성 첨삭만 오므로 따로 받는다. */
export async function getDeletedCorrections(worksheetId: number): Promise<Correction[]> {
  const result = record(
    await request(
      { method: 'get', url: `/api/v1/worksheets/${worksheetId}/corrections`, params: { status: 'DELETED' }, headers: authHeader() },
      '삭제된 첨삭을 불러오지 못했어요.',
    ),
  )
  return (Array.isArray(result.items) ? result.items : []).map(toCorrection).filter((item): item is Correction => item !== null)
}

/** 삭제한 첨삭을 되살린다. 되살린 첨삭(새 ETag 포함)을 돌려준다. */
export async function restoreCorrection(worksheetId: number, correction: Correction): Promise<Correction> {
  const result = await request(
    {
      method: 'post',
      url: `/api/v1/worksheets/${worksheetId}/corrections/${correction.id}/restore`,
      headers: { ...authHeader(), ...ifMatch(correction) },
    },
    '첨삭을 복원하지 못했어요. 다시 시도해 주세요.',
  )
  return toCorrection(result) ?? { ...correction, status: 'ACTIVE' }
}

/** 수기 첨삭을 저장한다. 표시 모양·색·위치는 저장 뒤 바꿀 수 없다. */
export async function createComment(
  worksheetId: number,
  comment: Pick<TeacherComment, 'pageId' | 'highlightType' | 'color' | 'regions' | 'content'>,
): Promise<TeacherComment> {
  const result = await request(
    { method: 'post', url: `/api/v1/worksheets/${worksheetId}/comments`, data: comment, headers: authHeader() },
    '수기 첨삭을 저장하지 못했어요. 다시 시도해 주세요.',
  )
  const saved = toComment(result)
  if (!saved) throw new ApiError('저장한 수기 첨삭을 확인할 수 없어요. 새로고침해 주세요.')
  return saved
}

/** 수기 첨삭의 내용만 고친다. */
export async function updateComment(worksheetId: number, comment: TeacherComment, content: string): Promise<TeacherComment> {
  const result = await request(
    {
      method: 'patch',
      url: `/api/v1/worksheets/${worksheetId}/comments/${comment.id}`,
      data: { content },
      headers: { ...authHeader(), ...ifMatch(comment) },
    },
    '수기 첨삭을 고치지 못했어요. 다시 시도해 주세요.',
  )
  return toComment(result) ?? { ...comment, content }
}

export async function deleteComment(worksheetId: number, comment: TeacherComment): Promise<void> {
  await request(
    { method: 'delete', url: `/api/v1/worksheets/${worksheetId}/comments/${comment.id}`, headers: { ...authHeader(), ...ifMatch(comment) } },
    '수기 첨삭을 삭제하지 못했어요. 다시 시도해 주세요.',
  )
}
