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
    onSuccess: (data, _variables, owner) => {
      if (ownerOf(useAuthStore.getState().user) === owner) queryClient.setQueryData(queryKeys.studentInsights(studentId), data)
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
