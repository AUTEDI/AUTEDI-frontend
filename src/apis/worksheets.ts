import { apiClient, ApiError, authHeader, request } from './client'
import type { Correction, CorrectionPage, CorrectionPerson } from '../types/correction'

export type CorrectionArea = 'GRAMMAR_SPELLING' | 'VOCABULARY_EXPRESSION' | 'SENTENCE_STRUCTURE' | 'CONTENT_SUMMARY'
export type CorrectionLevel = 'STANDARD' | 'ADVANCED'

/** 학생 상세에서 시작한 새 첨삭의 제목과 학생을 서버에 지정한다. */
export async function setWorksheetStudent(worksheetId: number, studentId: number, title: string, signal?: AbortSignal): Promise<void> {
  await request({ method: 'patch', url: `/api/v1/worksheets/${worksheetId}`, data: { title: title.trim(), studentId }, headers: authHeader(), signal }, '학습지에 학생을 지정하지 못했어요.')
}

// 기본 JSON 헤더를 덮어써야 axios가 FormData를 JSON으로 바꾸지 않고 boundary를 붙여 보낸다.
const multipartHeaders = () => ({ ...authHeader(), 'Content-Type': 'multipart/form-data' })
// 큰 사진 여러 장이나 휴대폰 회선에서도 올릴 시간을 넉넉히 준다.
const UPLOAD_TIMEOUT_MS = 60000

/** 올린 비율(0~1)을 알려주는 콜백. 전체 크기를 모르면 부르지 않는다. */
type OnProgress = (ratio: number) => void

const progressHandler = (onProgress?: OnProgress) =>
  onProgress && (({ loaded, total }: { loaded: number; total?: number }) => {
    if (total) onProgress(loaded / total)
  })

/** 사진들을 올려 새 학습지를 만들고 ID를 돌려준다. 올린 순서대로 페이지가 된다. */
export async function createWorksheet(files: File[], signal?: AbortSignal, onProgress?: OnProgress): Promise<number> {
  const form = new FormData()
  files.forEach((file) => form.append('file', file))
  const result = await request(
    {
      method: 'post',
      url: '/api/v1/worksheets',
      data: form,
      headers: multipartHeaders(),
      timeout: UPLOAD_TIMEOUT_MS,
      signal,
      onUploadProgress: progressHandler(onProgress),
    },
    '학습지를 올리지 못했어요. 다시 시도해 주세요.',
  )
  const id = (result as Record<string, unknown> | null)?.id
  if (typeof id !== 'number') throw new ApiError('올린 학습지를 확인할 수 없어요. 다시 시도해 주세요.')
  return id
}

/** DRAFT·FAILED 상태 학습지의 원본 사진을 바꾼다. (설정은 그대로 남는다) */
export async function replaceWorksheetFile(worksheetId: number, file: File, onProgress?: OnProgress): Promise<void> {
  const form = new FormData()
  form.append('file', file)
  await request(
    {
      method: 'put',
      url: `/api/v1/worksheets/${worksheetId}/file`,
      data: form,
      headers: multipartHeaders(),
      timeout: UPLOAD_TIMEOUT_MS,
      onUploadProgress: progressHandler(onProgress),
    },
    '사진을 올리지 못했어요. 다시 시도해 주세요.',
  )
}

/** 학습지 원본 사진을 파일로 받는다. 인증 헤더가 필요해 <img src>로 바로 걸 수 없다. */
export async function getWorksheetFile(worksheetId: number): Promise<File> {
  try {
    const { data } = await apiClient.get<Blob>(`/api/v1/worksheets/${worksheetId}/file`, {
      headers: authHeader(),
      responseType: 'blob',
      timeout: UPLOAD_TIMEOUT_MS,
    })
    return new File([data], `worksheet-${worksheetId}.${data.type === 'image/png' ? 'png' : 'jpg'}`, { type: data.type })
  } catch (error) {
    throw new ApiError('학습지 사진을 불러오지 못했어요.', { cause: error })
  }
}

/** 첨삭 영역과 수준을 저장한다. 기존 설정을 전체 교체한다. */
export async function saveWorksheetSettings(
  worksheetId: number,
  areas: { area: CorrectionArea; level: CorrectionLevel }[],
  signal?: AbortSignal,
): Promise<void> {
  await request(
    { method: 'put', url: `/api/v1/worksheets/${worksheetId}/settings`, data: { areas }, headers: authHeader(), signal },
    '첨삭 영역을 저장하지 못했어요. 다시 시도해 주세요.',
  )
}

const invalidList = () => new ApiError('첨삭 이력의 응답 형식을 확인할 수 없어요. 다시 불러와 주세요.')
const listRecord = (value: unknown): Record<string, unknown> => {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw invalidList()
  return value as Record<string, unknown>
}
const listCount = (value: unknown): number => {
  if (!Number.isSafeInteger(value) || (value as number) < 0) throw invalidList()
  return value as number
}
const listText = (value: unknown) => (typeof value === 'string' ? value : '')
const person = (value: unknown, idKey: string): CorrectionPerson => {
  const data = value == null ? {} : listRecord(value)
  return { id: data[idKey] == null ? '' : String(listCount(data[idKey])), name: listText(data.name) }
}

/** 목록의 한 줄. 저장 전(UNSAVED) 학습지는 명세상 오지 않지만, 오면 목록에서 뺀다. */
function toCorrection(value: unknown): Correction | null {
  const data = listRecord(value)
  const status = data.saveStatus === 'TEMP_SAVED' ? 'draft' : data.saveStatus === 'COMPLETED' ? 'completed' : null
  if (!status) return null
  return {
    id: String(listCount(data.worksheetId)),
    title: listText(data.title),
    status,
    student: person(data.student, 'studentId'),
    teacher: person(data.teacher, 'teacherId'),
    savedAt: listText(data.savedAt) || listText(data.lastWorkedAt),
    canView: data.canView === true,
    canResume: data.canResume === true,
  }
}

/**
 * 최근 저장한 학습지 목록(최근 작업 순). 임시 저장은 내가 올린 것만, 첨삭 완료는 같은 기관 전체가 온다.
 * page는 0부터, size는 1~100.
 */
export async function getRecentWorksheets(params: { page: number; size: number }, signal?: AbortSignal): Promise<CorrectionPage> {
  const data = listRecord(
    await request({ method: 'get', url: '/api/v1/worksheets/recent', params, headers: authHeader(), signal }, '첨삭 이력을 불러오지 못했어요.'),
  )
  if (!Array.isArray(data.items)) throw invalidList()
  const page = listCount(data.page), totalPages = listCount(data.totalPages)
  return {
    items: data.items.map(toCorrection).filter((item): item is Correction => item !== null),
    total: listCount(data.total),
    page,
    totalPages,
    hasNext: typeof data.hasNext === 'boolean' ? data.hasNext : page + 1 < totalPages,
  }
}

const ALL_PAGE_SIZE = 100
const ALL_PAGE_LIMIT = 50

/** 첨삭 이력 화면용: 저장한 학습지를 모든 페이지에 걸쳐 받는다. 검색·필터는 화면에서 한다. */
export async function getAllRecentWorksheets(signal?: AbortSignal): Promise<Correction[]> {
  const items: Correction[] = []
  for (let page = 0; page < ALL_PAGE_LIMIT; page += 1) {
    const result = await getRecentWorksheets({ page, size: ALL_PAGE_SIZE }, signal)
    items.push(...result.items)
    if (!result.hasNext) break
  }
  // 페이지를 받는 사이에 순서가 바뀌면 같은 학습지가 두 번 올 수 있다.
  return [...new Map(items.map(item => [item.id, item])).values()]
}
