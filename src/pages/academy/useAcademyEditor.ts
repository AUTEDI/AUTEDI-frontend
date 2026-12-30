import { useEffect, useRef, useState } from 'react'
import { useAuthStore } from '../../stores/useAuthStore'
import type { AcademySettings } from '../../types/academy'
import { queryClient } from '../../queries/queryClient'
import { queryKeys } from '../../queries/queries'
import { academyDraft, hasAcademyChanges, type AcademyDraft } from './academyDraft'
import saveAcademyDraft from './saveAcademyDraft'

export default function useAcademyEditor(initial: AcademySettings) {
  const [saved, setSaved] = useState(initial)
  const [draft, setDraft] = useState(() => academyDraft(initial))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [completed, setCompleted] = useState(false)
  const controllerRef = useRef<AbortController | null>(null)
  const dirty = hasAcademyChanges(saved, draft)

  // 캐시된 설정으로 먼저 열린 뒤 새 응답이 오면, 고치지 않은 상태일 때만 기준값과 초안을 새 값으로 맞춘다.
  // 고치는 중이면 입력을 지우지 않고 그대로 둔다(저장 시 바뀐 항목만 보낸다).
  const [received, setReceived] = useState(initial)
  if (initial !== received) {
    setReceived(initial)
    if (!dirty && !saving) {
      setSaved(initial)
      setDraft(academyDraft(initial))
    }
  }

  useEffect(() => () => controllerRef.current?.abort(), [])

  function edit(change: (previous: AcademyDraft) => AcademyDraft) {
    if (controllerRef.current) return
    setDraft(change)
    setError('')
  }

  async function save() {
    if (controllerRef.current || !dirty) return
    if (draft.grades.filter(grade => grade.enabled).length > 200) {
      setError('사용할 학년은 최대 200개까지 선택할 수 있어요.')
      return
    }
    const owner = useAuthStore.getState().user
    if (owner?.role !== 'DIRECTOR' || owner.academyId !== initial.academyId) return
    const controller = new AbortController()
    controllerRef.current = controller
    const active = () => !controller.signal.aborted && useAuthStore.getState().user === owner
    let partiallySaved = false
    setSaving(true)
    setError('')
    try {
      await saveAcademyDraft(saved, draft, controller.signal, (persisted, next) => {
        if (!active()) {
          controller.abort()
          controller.signal.throwIfAborted()
        }
        partiallySaved = true
        // 학년·반 이름이 바뀌면 학생 목록·필터와 학생 등록 창의 선택지도 바뀐다.
        queryClient.setQueryData(queryKeys.academySettings, persisted)
        void queryClient.invalidateQueries({ queryKey: queryKeys.students })
        setSaved(persisted)
        setDraft(next)
      })
      if (active()) setCompleted(true)
    } catch (error) {
      if (active()) {
        const message = error instanceof Error ? error.message : '학원 설정을 저장하지 못했어요. 다시 시도해주세요.'
        setError(`${partiallySaved ? '일부 변경은 저장했어요. 남은 변경을 다시 저장해주세요. ' : ''}${message}`)
      }
    } finally {
      if (controllerRef.current === controller) controllerRef.current = null
      if (!controller.signal.aborted) setSaving(false)
    }
  }

  return { draft, dirty, edit, save, saving, error, completed }
}
