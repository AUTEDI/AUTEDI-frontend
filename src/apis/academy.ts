import { ApiError, authHeader, request } from './client'
import type { AcademyClass, AcademyGrade, AcademySettings } from '../types/academy'

const invalid = () => new ApiError('학년·반 목록의 응답 형식을 확인할 수 없어요.')
function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw invalid()
  return value as Record<string, unknown>
}
function id(value: unknown): number {
  if (!Number.isSafeInteger(value) || (value as number) <= 0) throw invalid()
  return value as number
}
function name(value: unknown): string {
  if (typeof value !== 'string' || !value.trim()) throw invalid()
  return value
}

function gradeOption(value: unknown): AcademyGrade {
  const grade = record(value)
  if (!['ELEMENTARY', 'MIDDLE', 'CUSTOM'].includes(grade.group as string) || typeof grade.enabled !== 'boolean') throw invalid()
  return { id: id(grade.gradeId), name: name(grade.name), group: grade.group as AcademyGrade['group'], enabled: grade.enabled }
}

function classOption(value: unknown): AcademyClass {
  const item = record(value)
  return { id: id(item.classId), name: name(item.name) }
}

function settings(value: unknown): AcademySettings {
  const data = record(value)
  if (!Array.isArray(data.grades) || !Array.isArray(data.classes)) throw invalid()
  return {
    academyId: id(data.academyId),
    grades: data.grades.map(gradeOption),
    classes: data.classes.map(classOption),
  }
}

export async function getAcademySettings(signal?: AbortSignal): Promise<AcademySettings> {
  return settings(await request({ method: 'get', url: '/api/v1/academies/me/settings', headers: authHeader(), signal }, '학년·반 목록을 불러오지 못했어요.'))
}

export async function selectAcademyGrades(gradeIds: number[], signal?: AbortSignal): Promise<AcademySettings> {
  return settings(await request({ method: 'put', url: '/api/v1/academies/me/grades', data: { gradeIds }, headers: authHeader(), signal }, '사용 학년을 저장하지 못했어요.'))
}

export async function createAcademyGrade(gradeName: string, signal?: AbortSignal): Promise<AcademyGrade> {
  return gradeOption(await request({ method: 'post', url: '/api/v1/academies/me/grades', data: { name: gradeName.trim() }, headers: authHeader(), signal }, '학년을 추가하지 못했어요.'))
}

export async function createAcademyClass(className: string, signal?: AbortSignal): Promise<AcademyClass> {
  return classOption(await request({ method: 'post', url: '/api/v1/academies/me/classes', data: { name: className.trim() }, headers: authHeader(), signal }, '반을 추가하지 못했어요.'))
}

export async function renameAcademyClass(classId: number, className: string, signal?: AbortSignal): Promise<AcademyClass> {
  return classOption(await request({ method: 'patch', url: `/api/v1/academies/me/classes/${id(classId)}`, data: { name: className.trim() }, headers: authHeader(), signal }, '반 이름을 저장하지 못했어요.'))
}

export async function deleteAcademyClass(classId: number, signal?: AbortSignal): Promise<void> {
  await request({ method: 'delete', url: `/api/v1/academies/me/classes/${id(classId)}`, headers: authHeader(), signal }, '반을 삭제하지 못했어요.', { allowEmptyResponse: true })
}

export async function updateAcademyName(academyName: string, signal?: AbortSignal): Promise<{ academyId: number; name: string }> {
  const data = await request({ method: 'patch', url: '/api/v1/academies/me', data: { name: academyName.trim() }, headers: authHeader(), signal }, '학원명을 저장하지 못했어요.') as Record<string, unknown> | null
  if (!data || !Number.isSafeInteger(data.academyId) || (data.academyId as number) <= 0 || typeof data.name !== 'string' || !data.name.trim()) {
    throw new ApiError('저장한 학원 정보를 확인할 수 없어요. 계정 정보를 다시 불러와 주세요.')
  }
  return { academyId: data.academyId as number, name: data.name }
}
