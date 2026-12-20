import { ApiError, authHeader, request } from './client'
import { useAuthStore } from '../stores/useAuthStore'
import type { Teacher, TeacherInvitation, TeacherListItem, TeacherPage, TeacherSearch, TeacherUpdate, TeacherWorksheet } from '../types/teacher'

const invalid = () => new ApiError('선생님 정보의 응답 형식을 확인할 수 없어요. 다시 불러와 주세요.')
function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw invalid()
  return value as Record<string, unknown>
}
function text(value: unknown, required = false): string {
  if (value == null && !required) return ''
  if (typeof value !== 'string' || (required && !value.trim())) throw invalid()
  return value as string
}
function count(value: unknown): number {
  if (!Number.isSafeInteger(value) || (value as number) < 0) throw invalid()
  return value as number
}
function id(value: unknown): string {
  if (count(value) < 1) throw invalid()
  return String(value)
}
function enumeration<T extends string>(value: unknown, options: readonly T[]): T {
  if (!options.includes(value as T)) throw invalid()
  return value as T
}
function page<T>(value: unknown, parse: (item: unknown) => T): TeacherPage<T> {
  const data = record(value)
  if (!Array.isArray(data.items) || count(data.size) < 1) throw invalid()
  const page = count(data.page), totalPages = count(data.totalPages)
  return { items: data.items.map(parse), total: count(data.total), page, size: count(data.size), totalPages, hasNext: page + 1 < totalPages }
}
function directorHeaders() {
  if (useAuthStore.getState().user?.role !== 'DIRECTOR') throw new ApiError('선생님 관리는 원장만 이용할 수 있어요.', { status: 403 })
  return authHeader()
}
function teacher(value: unknown): Teacher {
  const data = record(value)
  return { id: id(data.teacherId), name: text(data.name, true), email: text(data.email, true), phoneNumber: text(data.phoneNumber), hireDate: text(data.hireDate), status: enumeration(data.status, ['ACTIVE', 'INACTIVE', 'LOCKED', 'RESIGNED']) }
}

export async function getTeachers(params: TeacherSearch, signal?: AbortSignal): Promise<TeacherPage<TeacherListItem>> {
  return page(await request({ method: 'get', url: '/api/v1/teachers', params, headers: directorHeaders(), signal }, '선생님 목록을 불러오지 못했어요.'), value => {
    const data = record(value)
    const status = enumeration(data.status, ['ACTIVE', 'INVITED', 'RESIGNED'])
    if (typeof data.registered !== 'boolean' || data.registered !== (status !== 'INVITED')) throw invalid()
    const teacherId = data.teacherId == null ? null : id(data.teacherId)
    const invitationId = data.invitationId == null ? null : id(data.invitationId)
    if (data.registered ? !teacherId : !invitationId || teacherId !== null) throw invalid()
    return { teacherId, invitationId, registered: data.registered, name: text(data.name), email: text(data.email, true), phoneNumber: text(data.phoneNumber), hireDate: text(data.hireDate), status, monthlyCorrectionCount: count(data.monthlyCorrectionCount), expiresAt: text(data.expiresAt) }
  })
}
export async function getTeacher(teacherId: string, signal?: AbortSignal): Promise<Teacher> {
  const result = teacher(await request({ method: 'get', url: `/api/v1/teachers/${teacherId}`, headers: directorHeaders(), signal }, '선생님 정보를 불러오지 못했어요.'))
  if (result.id !== teacherId) throw invalid()
  return result
}
export async function updateTeacher(teacherId: string, data: TeacherUpdate, signal?: AbortSignal): Promise<Teacher> {
  const result = teacher(await request({ method: 'patch', url: `/api/v1/teachers/${teacherId}`, data, headers: directorHeaders(), signal }, '선생님 정보를 저장하지 못했어요.'))
  if (result.id !== teacherId) throw invalid()
  return result
}
export async function inviteTeacher(data: { name: string; email: string }, signal?: AbortSignal): Promise<TeacherInvitation> {
  const result = record(await request({ method: 'post', url: '/api/v1/invitations', data, headers: directorHeaders(), signal }, '초대 메일을 보내지 못했어요.'))
  enumeration(result.status, ['PENDING', 'ACCEPTED', 'EXPIRED', 'REVOKED'])
  return { invitationId: id(result.invitationId), name: text(result.name, true), email: text(result.email, true), expiresAt: text(result.expiresAt, true) }
}
export async function resignTeacher(teacherId: string, signal?: AbortSignal): Promise<void> {
  const result = record(await request({ method: 'post', url: `/api/v1/teachers/${teacherId}/resign`, headers: directorHeaders(), signal }, '퇴사 처리하지 못했어요.'))
  if (id(result.teacherId) !== teacherId || result.status !== 'RESIGNED') throw invalid()
}
export async function getTeacherWorksheets(teacherId: string, params: { keyword?: string; month?: string; page: number; size: number }, signal?: AbortSignal): Promise<TeacherPage<TeacherWorksheet>> {
  return page(await request({ method: 'get', url: `/api/v1/teachers/${teacherId}/worksheets`, params, headers: directorHeaders(), signal }, '첨삭 이력을 불러오지 못했어요.'), value => {
    const data = record(value)
    if (typeof data.studentDeleted !== 'boolean') throw invalid()
    return { id: id(data.worksheetId), title: text(data.title), studentId: data.studentId == null ? null : id(data.studentId), studentName: text(data.studentName), studentDeleted: data.studentDeleted, saveStatus: enumeration(data.saveStatus, ['UNSAVED', 'TEMP_SAVED', 'COMPLETED']), firstSavedAt: text(data.firstSavedAt, true), lastSavedAt: text(data.lastSavedAt) }
  })
}
