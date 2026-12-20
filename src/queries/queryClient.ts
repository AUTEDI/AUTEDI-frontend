import { QueryClient } from '@tanstack/react-query'
import { ApiError } from '../apis/client'
import { useAuthStore } from '../stores/useAuthStore'
import type { AuthUser } from '../types/auth'

/** 요청 실패 시 네트워크 오류·서버 오류(5xx)만 한 번 다시 시도한다. 4xx·429는 바로 보여준다. */
function shouldRetry(failureCount: number, error: Error) {
  if (failureCount >= 1) return false
  if (!(error instanceof ApiError)) return false
  return error.status === undefined || error.status >= 500
}

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // 30초 안에 다시 들어온 화면은 요청 없이 캐시를 쓰고, 그 뒤에는 캐시를 먼저 보여준 채 뒤에서 갱신한다.
      staleTime: 30_000,
      gcTime: 10 * 60_000,
      retry: shouldRetry,
      // 오프라인이어도 요청을 보내 실패를 오류로 보여준다. 기본값('online')은 연결될 때까지 로딩만 보여준다.
      networkMode: 'always',
    },
    mutations: { retry: false, networkMode: 'always' },
  },
})

export const ownerKey = (user: AuthUser | null) => user ? `${user.academyId}:${user.userId}` : ''
let currentOwner = ownerKey(useAuthStore.getState().user)

// 로그아웃하거나 다른 계정으로 바뀌면 이전 계정의 캐시를 모두 버린다. 프로필 수정처럼 같은 계정의 객체만 바뀐 경우는 유지한다.
useAuthStore.subscribe(state => {
  const next = ownerKey(state.user)
  if (next === currentOwner) return
  currentOwner = next
  void queryClient.cancelQueries()
  queryClient.clear()
})
