import { useCallback, useEffect, useRef, useState } from 'react'
import { generateStudentInsights, getStudentInsights } from '../../../apis/studentInsights'
import { useAuthStore } from '../../../stores/useAuthStore'
import type { AuthUser } from '../../../types/auth'
import useStudentRequest from './useStudentRequest'

export default function useStudentInsights(studentId: string) {
  const owner = useAuthStore(state => state.user)
  const load = useCallback((signal: AbortSignal) => getStudentInsights(studentId, signal), [studentId])
  const resource = useStudentRequest(studentId, 'insights', load)
  const controllerRef = useRef<AbortController | null>(null)
  const [generation, setGeneration] = useState<{ owner: AuthUser | null; studentId: string; busy: boolean; error?: string } | null>(null)
  const currentGeneration = generation?.owner === owner && generation.studentId === studentId ? generation : null

  useEffect(() => () => {
    controllerRef.current?.abort()
    controllerRef.current = null
  }, [studentId, owner])

  async function generate() {
    if (controllerRef.current || resource.isLoading || resource.isRefreshing || !resource.data) return
    const controller = new AbortController()
    controllerRef.current = controller
    setGeneration({ owner, studentId, busy: true })
    try {
      const data = await generateStudentInsights(studentId, controller.signal)
      if (!controller.signal.aborted && useAuthStore.getState().user === owner) {
        resource.updateData(data)
        setGeneration({ owner, studentId, busy: false })
      }
    } catch (error) {
      if (!controller.signal.aborted && useAuthStore.getState().user === owner) {
        setGeneration({ owner, studentId, busy: false, error: error instanceof Error ? error.message : 'AI 인사이트를 생성하지 못했어요.' })
      }
    } finally {
      if (controllerRef.current === controller) controllerRef.current = null
    }
  }

  return { ...resource, generate, isGenerating: currentGeneration?.busy === true, generationError: currentGeneration?.error }
}
