import { ApiError, authHeader, request } from './client'
import type { AuthUser } from '../types/auth'

export type PasswordChangeRequest = { currentPassword: string; newPassword: string }

function user(value: unknown): AuthUser {
  const data = value as Record<string, unknown> | null
  if (!data || typeof data !== 'object'
    || !Number.isSafeInteger(data.userId) || (data.userId as number) <= 0
    || !Number.isSafeInteger(data.academyId) || (data.academyId as number) <= 0
    || !['email', 'name', 'academyName'].every(key => typeof data[key] === 'string' && (data[key] as string).trim())
    || !['DIRECTOR', 'TEACHER'].includes(data.role as string)
    || !['ACTIVE', 'EXPIRED', 'SUSPENDED'].includes(data.subscriptionStatus as string)) {
    throw new ApiError('계정 정보의 응답 형식을 확인할 수 없어요. 다시 불러와 주세요.')
  }
  return { userId: data.userId as number, academyId: data.academyId as number, email: data.email as string, name: data.name as string, academyName: data.academyName as string, role: data.role as string, subscriptionStatus: data.subscriptionStatus as string }
}

export async function getMyProfile(signal?: AbortSignal): Promise<AuthUser> {
  return user(await request({ method: 'get', url: '/api/v1/users/me', headers: authHeader(), signal }, '계정 정보를 불러오지 못했어요.'))
}

export async function updateMyName(name: string, signal?: AbortSignal): Promise<AuthUser> {
  return user(await request({ method: 'patch', url: '/api/v1/users/me', data: { name: name.trim() }, headers: authHeader(), signal }, '이름을 저장하지 못했어요.'))
}

export async function changeMyPassword(data: PasswordChangeRequest, signal?: AbortSignal): Promise<void> {
  await request({ method: 'patch', url: '/api/v1/users/me/password', data, headers: authHeader(), signal }, '비밀번호를 변경하지 못했어요.')
}
