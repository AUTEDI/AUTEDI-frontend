import { useEffect, useState } from 'react'
import { validateInvitation } from '../../apis/invitations'
import type { InvitationInfo } from '../../types/auth'

type Result = { token: string; revision: number; data?: InvitationInfo; error?: string }

export default function useInvitation(token: string) {
  const [revision, setRevision] = useState(0)
  const [result, setResult] = useState<Result | null>(null)
  const settled = result?.token === token && result.revision === revision
  const missing = !token.trim()

  useEffect(() => {
    if (!token.trim()) return
    const controller = new AbortController()
    void validateInvitation(token, controller.signal).then(data => {
      if (!controller.signal.aborted) setResult({ token, revision, data })
    }).catch((error: unknown) => {
      if (!controller.signal.aborted) setResult({ token, revision, error: error instanceof Error ? error.message : '초대 정보를 확인하지 못했어요.' })
    })
    return () => controller.abort()
  }, [token, revision])

  return {
    data: settled ? result.data : undefined,
    error: missing ? '올바른 초대 링크가 아니에요. 초대 메일의 가입 링크로 다시 접속해주세요.' : settled ? result.error : undefined,
    isLoading: !missing && !settled,
    reload: () => setRevision(value => value + 1),
  }
}
