import { ApiError, authHeader, request } from './client'
import type { AcademyGrade, AcademySettings } from '../types/academy'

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

export async function getAcademySettings(signal?: AbortSignal): Promise<AcademySettings> {
  const data = record(await request({ method: 'get', url: '/api/v1/academies/me/settings', headers: authHeader(), signal }, '학년·반 목록을 불러오지 못했어요.'))
  if (!Array.isArray(data.grades) || !Array.isArray(data.classes)) throw invalid()
  return {
    academyId: id(data.academyId),
    grades: data.grades.map(value => {
      const grade = record(value)
      if (!['ELEMENTARY', 'MIDDLE', 'CUSTOM'].includes(grade.group as string) || typeof grade.enabled !== 'boolean') throw invalid()
      return { id: id(grade.gradeId), name: name(grade.name), group: grade.group as AcademyGrade['group'], enabled: grade.enabled }
    }),
    classes: data.classes.map(value => {
      const item = record(value)
      return { id: id(item.classId), name: name(item.name) }
    }),
  }
}

export async function updateAcademyName(academyName: string, signal?: AbortSignal): Promise<{ academyId: number; name: string }> {
  const data = await request({ method: 'patch', url: '/api/v1/academies/me', data: { name: academyName.trim() }, headers: authHeader(), signal }, '학원명을 저장하지 못했어요.') as Record<string, unknown> | null
  if (!data || !Number.isSafeInteger(data.academyId) || (data.academyId as number) <= 0 || typeof data.name !== 'string' || !data.name.trim()) {
    throw new ApiError('저장한 학원 정보를 확인할 수 없어요. 계정 정보를 다시 불러와 주세요.')
  }
  return { academyId: data.academyId as number, name: data.name }
}
