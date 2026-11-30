import { ApiError, authHeader, request } from './client'
import type { DuplicateStudentCandidate, Student, StudentCreateRequest, StudentList, StudentSearchParams, StudentUpdateRequest } from '../types/student'

function record(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null ? value as Record<string, unknown> : null
}

function optionalText(value: unknown): string {
  if (value === undefined || value === null) return ''
  if (typeof value !== 'string') throw new ApiError('학생 정보의 응답 형식을 확인할 수 없어요.')
  return value
}

function optionalId(value: unknown): number | null {
  if (value == null) return null
  if (!Number.isSafeInteger(value) || (value as number) <= 0) throw new ApiError('학생 정보의 응답 형식을 확인할 수 없어요.')
  return value as number
}

function parseStudent(value: unknown): Student {
  const data = record(value)
  if (!data || !Number.isSafeInteger(data.studentId) || (data.studentId as number) <= 0
    || typeof data.name !== 'string' || !data.name.trim() || typeof data.grade !== 'string' || !data.grade.trim()) {
    throw new ApiError('학생 정보를 확인할 수 없어요. 목록을 다시 불러와 주세요.')
  }
  return {
    id: String(data.studentId), name: data.name, grade: data.grade,
    className: optionalText(data.className),
    gradeId: optionalId(data.gradeId), classId: optionalId(data.classId),
    studentPhone: optionalText(data.studentPhone), guardianPhone: optionalText(data.guardianPhone),
  }
}

export async function createStudent(data: StudentCreateRequest): Promise<Student> {
  const result = await request(
    { method: 'post', url: '/api/v1/students', data, headers: authHeader() },
    '학생을 등록하지 못했어요. 다시 시도해 주세요.',
  )
  // 201도 공통 응답 봉투의 result를 사용한다. 클라이언트에서 임의 ID를 만들지 않는다.
  return parseStudent(result)
}

export async function getStudent(studentId: string, signal?: AbortSignal): Promise<Student> {
  return parseStudent(await request(
    { method: 'get', url: `/api/v1/students/${studentId}`, headers: authHeader(), signal },
    '학생 정보를 불러오지 못했어요.',
  ))
}

export async function updateStudent(studentId: string, data: StudentUpdateRequest): Promise<Student> {
  return parseStudent(await request(
    { method: 'patch', url: `/api/v1/students/${studentId}`, data, headers: authHeader() },
    '학생 정보를 저장하지 못했어요.',
  ))
}

export async function deleteStudent(studentId: string, signal?: AbortSignal): Promise<void> {
  await request(
    { method: 'delete', url: `/api/v1/students/${studentId}`, headers: authHeader(), signal },
    '학생을 삭제하지 못했어요. 다시 시도해 주세요.',
    { allowEmptyResponse: true },
  )
}

export async function getStudents(params: StudentSearchParams, signal?: AbortSignal): Promise<StudentList> {
  const result = record(await request(
    { method: 'get', url: '/api/v1/students', params, headers: authHeader(), signal },
    '학생 목록을 불러오지 못했어요. 다시 시도해 주세요.',
  ))
  const counts = result && [result.total, result.page, result.size, result.totalPages]
  if (!result || !Array.isArray(result.items) || !counts?.every(value => Number.isSafeInteger(value) && (value as number) >= 0)
    || (result.size as number) < 1 || typeof result.hasNext !== 'boolean') {
    throw new ApiError('학생 목록의 응답 형식을 확인할 수 없어요.')
  }
  return { items: result.items.map(parseStudent), total: result.total as number, page: result.page as number, size: result.size as number, totalPages: result.totalPages as number, hasNext: result.hasNext }
}

export function getDuplicateStudentCandidates(error: unknown): DuplicateStudentCandidate[] | null {
  if (!(error instanceof ApiError) || error.status !== 409 || error.code !== 'STUDENT_002') return null
  const candidates = record(error.details)?.candidates
  if (!Array.isArray(candidates)) return []
  return candidates.flatMap(value => {
    try {
      const { id, name, grade, className } = parseStudent(value)
      return [{ id, name, grade, className }]
    } catch { return [] }
  })
}
