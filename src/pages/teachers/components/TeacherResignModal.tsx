import { useId } from 'react'
import { resignTeacher } from '../../../apis/teachers'
import ActionButton from '../../../components/common/ActionButton'
import Modal from '../../../components/common/Modal'
import type { Teacher } from '../../../types/teacher'
import useTeacherMutation from '../useTeacherMutation'

export default function TeacherResignModal({ teacher, onClose, onResigned }: { teacher: Teacher; onClose: () => void; onResigned: () => void }) {
  const headingId = useId()
  const { run, busy, error } = useTeacherMutation()
  return <Modal open variant="confirmation" labelledBy={headingId} onClose={onClose} closeDisabled={busy}>
    <div className="px-ds-48" aria-busy={busy}>
      <div className="flex flex-col gap-ds-8 py-ds-32 text-center">
        <h2 id={headingId} className="break-words text-h3 text-text-neutral-default">{teacher.name} 선생님을<br />퇴사 상태로 변경하시겠어요?</h2>
        <p className="text-body1-regular text-text-neutral-muted">퇴사 처리 이후에는 되돌릴 수 없어요</p>
      </div>
      {error && <p role="alert" className="text-body2-regular text-text-accent-red">{error}</p>}
      <div className="flex gap-ds-12 pt-ds-24 pb-ds-48">
        <ActionButton size="md" variant="secondary" autoFocus disabled={busy} className="min-w-0 flex-1" onClick={onClose}>취소</ActionButton>
        <ActionButton size="md" disabled={busy} className="min-w-0 flex-1" onClick={() => void run(signal => resignTeacher(teacher.id, signal), onResigned)}>{busy ? '처리 중…' : '퇴사 처리하기'}</ActionButton>
      </div>
    </div>
  </Modal>
}
