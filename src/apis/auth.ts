import axios from 'axios'
import type { AuthSession, LoginCredentials, LoginResponse, LogoutResponse, SignupCredentials, SignupResult } from '../types/auth'
import { ApiError, apiClient, request, serverMessage } from './client'

export function isAuthSession(value: unknown): value is AuthSession {
  if (typeof value !== 'object' || value === null) return false
  const session = value as Record<string, unknown>
  if (typeof session.accessToken !== 'string' || !session.accessToken
    || typeof session.refreshToken !== 'string' || !session.refreshToken
    || typeof session.user !== 'object' || session.user === null) return false

  const user = session.user as Record<string, unknown>
  return typeof user.userId === 'number'
    && typeof user.email === 'string'
    && typeof user.name === 'string'
    && typeof user.role === 'string'
    && typeof user.academyId === 'number'
    && typeof user.academyName === 'string'
    && typeof user.subscriptionStatus === 'string'
}

export async function login(credentials: LoginCredentials): Promise<AuthSession> {
  let data: LoginResponse
  try {
    const response = await apiClient.post<LoginResponse>('/api/v1/auth/login', credentials)
    data = response.data
  } catch (error) {
    if (axios.isAxiosError(error)) {
      const message = serverMessage(error.response?.data)
      if (message) throw new Error(message, { cause: error })
      if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
        throw new Error('요청 시간이 초과됐어요. 잠시 후 다시 시도해주세요.', { cause: error })
      }
      if (!error.response) throw new Error('서버에 연결할 수 없어요. 잠시 후 다시 시도해주세요.', { cause: error })
    }
    throw new Error('로그인하지 못했어요. 이메일과 비밀번호를 확인해주세요.', { cause: error })
  }

  if (data?.isSuccess !== true) {
    throw new Error(serverMessage(data) ?? '로그인하지 못했어요. 이메일과 비밀번호를 확인해주세요.')
  }
  if (!isAuthSession(data.result)) {
    throw new Error('로그인 정보를 확인할 수 없어요. 잠시 후 다시 시도해주세요.')
  }
  return data.result
}

export async function logout(refreshToken: string, accessToken: string | null): Promise<void> {
  let response
  try {
    response = await apiClient.post<LogoutResponse>(
      '/api/v1/auth/logout',
      { refreshToken },
      { headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : undefined },
    )
  } catch (error) {
    if (axios.isAxiosError(error)) {
      const message = serverMessage(error.response?.data)
      if (message) throw new Error(message, { cause: error })
      if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
        throw new Error('요청 시간이 초과됐어요. 잠시 후 다시 시도해주세요.', { cause: error })
      }
      if (!error.response) throw new Error('서버에 연결할 수 없어요. 잠시 후 다시 시도해주세요.', { cause: error })
    }
    throw new Error('로그아웃하지 못했어요. 다시 시도해주세요.', { cause: error })
  }

  if (response.status !== 204 && response.data?.isSuccess !== true) {
    throw new Error(serverMessage(response.data) ?? '로그아웃하지 못했어요. 다시 시도해주세요.')
  }
}

export async function signup(credentials: SignupCredentials, signal?: AbortSignal): Promise<SignupResult> {
  const data = await request({ method: 'post', url: '/api/v1/auth/signup', data: { token: credentials.token, email: credentials.email, name: credentials.name.trim(), password: credentials.password }, signal }, '회원가입을 완료하지 못했어요. 다시 시도해주세요.') as Record<string, unknown> | null
  if (!data || !Number.isSafeInteger(data.userId) || (data.userId as number) <= 0
    || typeof data.email !== 'string' || data.email.toLowerCase() !== credentials.email.toLowerCase()
    || typeof data.name !== 'string' || !data.name.trim() || data.role !== 'TEACHER') {
    throw new ApiError('가입 결과를 확인할 수 없어요. 로그인 화면에서 가입 여부를 확인해주세요.')
  }
  return { userId: data.userId as number, email: data.email, name: data.name, role: data.role }
}
