import { useEffect, useState } from 'react'
import { getMyProfile } from '../../apis/users'
import { useAuthStore } from '../../stores/useAuthStore'
import type { AuthUser } from '../../types/auth'

/** 프로필 수정은 사용자 객체를 바꾸므로, 조회 키는 사용자·학원 ID로 유지한다. */
export default function useAccountProfile() {
  const userId = useAuthStore(state => state.user?.userId)
  const academyId = useAuthStore(state => state.user?.academyId)
  const [revision, setRevision] = useState(0)
  const key = JSON.stringify([userId, academyId, revision])
  const [result, setResult] = useState<{ key: string; data?: AuthUser; error?: string }>({ key: '' })

  useEffect(() => {
    const owner = useAuthStore.getState().user
    if (!owner) return
    const controller = new AbortController()
    void getMyProfile(controller.signal).then(profile => {
      if (controller.signal.aborted || useAuthStore.getState().user !== owner) return
      if (profile.userId !== owner.userId || profile.academyId !== owner.academyId) throw new Error('현재 계정의 정보를 확인할 수 없어요.')
      useAuthStore.setState({ user: profile })
      setResult({ key, data: profile })
    }).catch((error: unknown) => {
      if (!controller.signal.aborted && useAuthStore.getState().user === owner) setResult({ key, error: error instanceof Error ? error.message : '계정 정보를 불러오지 못했어요.' })
    })
    return () => controller.abort()
  }, [key])

  return { data: result.key === key ? result.data : undefined, error: result.key === key ? result.error : undefined, reload: () => setRevision(value => value + 1) }
}
