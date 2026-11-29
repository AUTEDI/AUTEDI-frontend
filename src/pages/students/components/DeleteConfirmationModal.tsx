import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import ActionButton from '../../../components/common/ActionButton'
import Modal from '../../../components/common/Modal'
import { useAuthStore } from '../../../stores/useAuthStore'

type Props = {
  title: string
  children: ReactNode
  onClose: () => void
  onDelete: (signal: AbortSignal) => Promise<void>
  onDeleted: () => void
}

export default function DeleteConfirmationModal({ title, children, onClose, onDelete, onDeleted }: Props) {
  const headingId = useId()
  const owner = useAuthStore(state => state.user)
  const controllerRef = useRef<AbortController | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => () => { controllerRef.current?.abort() }, [])

  async function confirmDelete() {
    if (controllerRef.current || !owner || useAuthStore.getState().user !== owner) return
    const controller = new AbortController()
    controllerRef.current = controller
    setDeleting(true)
    setError('')
    try {
      await onDelete(controller.signal)
      if (!controller.signal.aborted && useAuthStore.getState().user === owner) onDeleted()
    } catch (error) {
      if (!controller.signal.aborted && useAuthStore.getState().user === owner) {
        setError(error instanceof Error ? error.message : '삭제하지 못했어요. 다시 시도해 주세요.')
      }
    } finally {
      if (controllerRef.current === controller) controllerRef.current = null
      if (!controller.signal.aborted) setDeleting(false)
    }
  }

  return <Modal open onClose={onClose} closeDisabled={deleting} labelledBy={headingId} title={title}>
    <div className="px-ds-48">
      <div className="py-ds-20 text-body2-regular text-text-neutral-subtle">{children}</div>
      {error && <p role="alert" className="text-body2-regular text-text-accent-red">{error}</p>}
      <div className="flex gap-ds-12 pt-ds-24 pb-ds-48">
        <ActionButton size="md" variant="secondary" autoFocus disabled={deleting} className="flex-1" onClick={onClose}>취소</ActionButton>
        <ActionButton size="md" disabled={deleting} className="flex-1" onClick={() => void confirmDelete()}>{deleting ? '삭제 중…' : '삭제하기'}</ActionButton>
      </div>
    </div>
  </Modal>
}
