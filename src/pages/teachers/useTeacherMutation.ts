import { useEffect, useRef, useState } from 'react'
import { useAuthStore } from '../../stores/useAuthStore'

/** 변경 요청은 한 번만 보내고, 화면·계정이 바뀐 뒤의 응답은 반영하지 않는다. */
export default function useTeacherMutation() {
  const owner = useAuthStore(state => state.user)
  const controllerRef = useRef<AbortController | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => () => { controllerRef.current?.abort(); controllerRef.current = null }, [owner])

  async function run<T>(operation: (signal: AbortSignal) => Promise<T>, onSuccess: (value: T) => void) {
    if (controllerRef.current) return
    if (!owner || owner.role !== 'DIRECTOR' || useAuthStore.getState().user !== owner) {
      setError('선생님 관리는 원장만 이용할 수 있어요.')
      return
    }
    const controller = new AbortController()
    controllerRef.current = controller
    setBusy(true)
    setError('')
    try {
      const value = await operation(controller.signal)
      if (!controller.signal.aborted && useAuthStore.getState().user === owner) onSuccess(value)
    } catch (error) {
      if (!controller.signal.aborted && useAuthStore.getState().user === owner) setError(error instanceof Error ? error.message : '처리하지 못했어요. 다시 시도해 주세요.')
    } finally {
      if (controllerRef.current === controller) controllerRef.current = null
      if (!controller.signal.aborted) setBusy(false)
    }
  }
  return { run, busy, error, clearError: () => setError('') }
}
