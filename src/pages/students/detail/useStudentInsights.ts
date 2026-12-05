import { useMutation, useQueryClient } from '@tanstack/react-query'
import { generateStudentInsights } from '../../../apis/studentInsights'
import { queryKeys, studentInsightsQuery } from '../../../queries/queries'
import useApiQuery, { errorMessage } from '../../../queries/useApiQuery'
import { useAuthStore } from '../../../stores/useAuthStore'
import type { AuthUser } from '../../../types/auth'

const ownerOf = (user: AuthUser | null) => user ? `${user.academyId}:${user.userId}` : ''

export default function useStudentInsights(studentId: string) {
  const queryClient = useQueryClient()
  const resource = useApiQuery(studentInsightsQuery(studentId))
  const generation = useMutation({
    mutationFn: () => generateStudentInsights(studentId),
    // 생성하는 동안 다른 계정으로 바뀌었으면 결과를 캐시에 넣지 않는다.
    onMutate: () => ownerOf(useAuthStore.getState().user),
    onSuccess: async (data, _variables, owner) => {
      const sameOwner = () => ownerOf(useAuthStore.getState().user) === owner
      if (!sameOwner()) return
      // 생성 전에 시작된 조회가 늦게 끝나 새 인사이트를 이전 값으로 덮어쓰지 않게 먼저 취소한다.
      const queryKey = queryKeys.studentInsights(studentId)
      await queryClient.cancelQueries({ queryKey, exact: true })
      if (sameOwner()) queryClient.setQueryData(queryKey, data)
    },
  })

  function generate() {
    if (generation.isPending || resource.isLoading || resource.isRefreshing || !resource.data) return
    generation.mutate()
  }

  return {
    ...resource, generate, isGenerating: generation.isPending,
    generationError: generation.isError ? errorMessage(generation.error, 'AI 인사이트를 생성하지 못했어요.') : undefined,
  }
}
