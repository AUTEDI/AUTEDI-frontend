import { useId } from 'react'
import ActionButton from './ActionButton'
import Modal from './Modal'

export default function NoticeModal({ title, description, onClose }: { title: string; description?: string; onClose: () => void }) {
  const headingId = useId()
  return <Modal open variant="confirmation" labelledBy={headingId} onClose={onClose}>
    <div className="flex flex-col gap-ds-8 px-ds-48 py-ds-32 text-center">
      <h2 id={headingId} className="break-words text-h3 text-text-neutral-default">{title}</h2>
      {description && <p className="break-words text-body1-regular text-text-neutral-muted">{description}</p>}
    </div>
    <div className="px-ds-48 pt-ds-24 pb-ds-48">
      <ActionButton size="md" className="w-full" autoFocus onClick={onClose}>확인</ActionButton>
    </div>
  </Modal>
}
