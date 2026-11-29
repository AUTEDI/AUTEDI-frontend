import { useEffect, useState } from 'react'
import { useAuthStore } from '../../../stores/useAuthStore'
import type { AuthUser } from '../../../types/auth'

type Result<T> = { owner: AuthUser | null; scope: string; key: string; data?: T; error?: string }

/** 같은 학생의 조회 조건 변경에는 기존 결과를 유지하고, 이전 요청과 계정의 결과는 버린다. */
export default function useStudentRequest<T>(scope: string, query: string, load: (signal: AbortSignal) => Promise<T>) {
  const owner = useAuthStore(state => state.user)
  const [revision, setRevision] = useState(0)
  const [result, setResult] = useState<Result<T>>({ owner, scope, key: '' })
  const key = JSON.stringify([query, revision])
  const matches = result.owner === owner && result.scope === scope
  const settled = matches && result.key === key
  const data = matches ? result.data : undefined
  useEffect(() => {
    const controller = new AbortController()
    void load(controller.signal).then(data => {
      if (!controller.signal.aborted) setResult({ owner, scope, key, data })
    }).catch((error: unknown) => {
      if (!controller.signal.aborted) setResult(previous => ({
        owner, scope, key, data: previous.owner === owner && previous.scope === scope ? previous.data : undefined,
        error: error instanceof Error ? error.message : '정보를 불러오지 못했어요. 다시 시도해 주세요.',
      }))
    })
    return () => controller.abort()
  }, [owner, scope, key, load])
  return { data, error: settled ? result.error : undefined, isLoading: !settled && !data, isRefreshing: !settled && Boolean(data), reload: () => setRevision(value => value + 1), updateData: (data: T) => setResult({ owner, scope, key, data }) }
}
