import { useQuery, useQueryClient, type QueryKey, type UseQueryOptions } from '@tanstack/react-query'
import { useAuthStore } from '../stores/useAuthStore'
import { ownerKey } from './queryClient'

export function errorMessage(error: unknown, fallback = '정보를 불러오지 못했어요. 다시 시도해 주세요.') {
  return error instanceof Error ? error.message : fallback
}

/**
 * 화면에서 쓰던 { data, error, isLoading, isRefreshing, reload, updateData } 모양으로 useQuery를 감싼다.
 * - isLoading: 보여줄 데이터가 아직 없다(첫 조회).
 * - isRefreshing: 조건이 바뀌어 이전 결과를 보여주는 중이거나, 실패 뒤 다시 불러오는 중이다.
 *   캐시를 뒤에서 갱신하는 동안에는 false라 화면에 로딩이 뜨지 않는다.
 * - updateData: 저장 결과를 캐시에 쓴다. 진행 중인 조회가 이전 값으로 덮어쓰지 않게 먼저 취소하고,
 *   저장하는 동안 다른 계정으로 바뀌었으면 쓰지 않는다.
 */
export default function useApiQuery<T, K extends QueryKey>(options: UseQueryOptions<T, Error, T, K>) {
  const queryClient = useQueryClient()
  const query = useQuery(options)
  const { data, isFetching, isPlaceholderData, refetch } = query
  const failed = query.isError && !isFetching
  // 저장을 시작한 화면의 계정. 계정이 바뀌면 화면이 다시 그려지므로, 늦게 끝난 이전 계정의 저장은 아래에서 걸러진다.
  const owner = ownerKey(useAuthStore.getState().user)
  return {
    data,
    error: failed ? errorMessage(query.error) : undefined,
    isLoading: data === undefined && !failed,
    isRefreshing: data !== undefined && (isPlaceholderData || (isFetching && query.isError)),
    reload: () => { void refetch() },
    updateData: async (next: T) => {
      const sameOwner = () => ownerKey(useAuthStore.getState().user) === owner
      if (!sameOwner()) return
      await queryClient.cancelQueries({ queryKey: options.queryKey, exact: true })
      if (sameOwner()) queryClient.setQueryData<T>(options.queryKey, next)
    },
  }
}
