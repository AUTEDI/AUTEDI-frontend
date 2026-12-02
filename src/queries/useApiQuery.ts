import { useQuery, useQueryClient, type QueryKey, type UseQueryOptions } from '@tanstack/react-query'

export function errorMessage(error: unknown, fallback = '정보를 불러오지 못했어요. 다시 시도해 주세요.') {
  return error instanceof Error ? error.message : fallback
}

/**
 * 화면에서 쓰던 { data, error, isLoading, isRefreshing, reload, updateData } 모양으로 useQuery를 감싼다.
 * - isLoading: 보여줄 데이터가 아직 없다(첫 조회).
 * - isRefreshing: 조건이 바뀌어 이전 결과를 보여주는 중이거나, 실패 뒤 다시 불러오는 중이다.
 *   캐시를 뒤에서 갱신하는 동안에는 false라 화면에 로딩이 뜨지 않는다.
 */
export default function useApiQuery<T, K extends QueryKey>(options: UseQueryOptions<T, Error, T, K>) {
  const queryClient = useQueryClient()
  const query = useQuery(options)
  const { data, isFetching, isPlaceholderData, refetch } = query
  const failed = query.isError && !isFetching
  return {
    data,
    error: failed ? errorMessage(query.error) : undefined,
    isLoading: data === undefined && !failed,
    isRefreshing: data !== undefined && (isPlaceholderData || (isFetching && query.isError)),
    reload: () => { void refetch() },
    updateData: (next: T) => { queryClient.setQueryData<T>(options.queryKey, next) },
  }
}
