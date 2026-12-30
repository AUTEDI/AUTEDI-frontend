import { useId } from 'react'
import ActionButton from '../../../components/common/ActionButton'
import Modal from '../../../components/common/Modal'

export default function AcademyClassDeleteModal({ name, onClose, onConfirm }: { name: string; onClose: () => void; onConfirm: () => void }) {
  const headingId = useId()
  return <Modal open labelledBy={headingId} variant="confirmation" onClose={onClose}>
    <div className="px-ds-48">
      <div className="flex flex-col gap-ds-8 py-ds-36 text-center">
        <h2 id={headingId} className="break-words text-h3 text-text-neutral-default">{name}을 삭제할까요?</h2>
        <p className="text-body1-regular text-text-neutral-muted">변경 내용을 저장하면 삭제돼요.<br />학생이 배정된 반은 삭제할 수 없어요.</p>
      </div>
      <div className="flex gap-ds-12 pt-ds-24 pb-ds-48">
        <ActionButton size="md" variant="secondary" className="min-w-0 flex-1 font-medium!" autoFocus onClick={onClose}>취소</ActionButton>
        <ActionButton size="md" className="min-w-0 flex-1 font-medium!" onClick={onConfirm}>삭제</ActionButton>
      </div>
    </div>
  </Modal>
}
