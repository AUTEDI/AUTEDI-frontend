import { ApiError, request } from './client'
import type { InvitationInfo } from '../types/auth'

export async function validateInvitation(token: string, signal?: AbortSignal): Promise<InvitationInfo> {
  const data = await request({ method: 'get', url: '/api/v1/invitations/validate', params: { token }, signal }, '초대 정보를 확인하지 못했어요. 다시 시도해주세요.') as Record<string, unknown> | null
  if (!data || typeof data !== 'object' || Array.isArray(data) || typeof data.valid !== 'boolean') {
    throw new ApiError('초대 정보의 응답 형식을 확인할 수 없어요. 다시 시도해주세요.')
  }
  if (!data.valid) throw new ApiError('만료되었거나 사용할 수 없는 초대 링크예요. 원장님께 새 초대 메일을 요청해주세요.')
  if (typeof data.email !== 'string' || !data.email.trim() || typeof data.academyName !== 'string' || !data.academyName.trim()
    || (data.name != null && typeof data.name !== 'string')) {
    throw new ApiError('초대 정보의 응답 형식을 확인할 수 없어요. 다시 시도해주세요.')
  }
  return { email: data.email.trim(), name: typeof data.name === 'string' ? data.name.trim() : '', academyName: data.academyName }
}
