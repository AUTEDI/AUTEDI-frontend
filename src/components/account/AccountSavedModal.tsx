import { useId } from 'react'
import completedIcon from '../../assets/teachers/completed.svg'
import ActionButton from '../common/ActionButton'
import Modal from '../common/Modal'

export default function AccountSavedModal({ onClose, title = '계정 설정이 완료되었어요' }: { onClose: () => void; title?: string }) {
  const headingId = useId()
  return <Modal open onClose={onClose} labelledBy={headingId} variant="confirmation">
    <div className="flex flex-col items-center gap-ds-24 px-ds-48 py-ds-36">
      <span aria-hidden="true" className="relative flex size-[64px] items-center justify-center rounded-ds-medium bg-icon-brand-weak">
        <span className="relative size-ds-48"><img src={completedIcon} alt="" className="absolute top-[2.88px] left-[0.956px] max-w-none" /></span>
      </span>
      <div className="flex w-full flex-col gap-ds-8 text-center">
        <h2 id={headingId} className="text-h3 text-text-neutral-default">{title}</h2>
        <p role="status" className="text-body1-regular text-text-neutral-muted">메인 화면으로 이동할게요</p>
      </div>
    </div>
    <div className="px-ds-48 pt-ds-24 pb-ds-48">
      <ActionButton size="md" className="w-full" autoFocus onClick={onClose}>확인</ActionButton>
    </div>
  </Modal>
}
