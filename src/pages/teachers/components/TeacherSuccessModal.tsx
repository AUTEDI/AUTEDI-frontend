import { useEffect, useId } from 'react'
import completedIcon from '../../../assets/teachers/completed.svg'
import Modal from '../../../components/common/Modal'

export default function TeacherSuccessModal({ resigned = false, onClose }: { resigned?: boolean; onClose: () => void }) {
  const headingId = useId()
  useEffect(() => {
    const timer = window.setTimeout(onClose, 3000)
    return () => window.clearTimeout(timer)
  }, [onClose])
  return <Modal open variant="confirmation" labelledBy={headingId} onClose={onClose}>
    <div role="status" className="px-ds-48">
      <div className="flex flex-col items-center gap-ds-24 py-ds-36">
        <span aria-hidden="true" className="flex size-[64px] items-center justify-center rounded-ds-medium bg-icon-brand-weak">
          <span className="relative size-ds-48"><img src={completedIcon} alt="" className="absolute top-[2.88px] left-[0.956px] max-w-none" /></span>
        </span>
        <div className="flex w-full flex-col gap-ds-8 text-center">
          <h2 id={headingId} className="text-h3 text-text-neutral-default">{resigned ? '퇴사 처리가 완료되었어요' : '선생님 정보 수정이 완료되었어요'}</h2>
          {resigned && <p className="text-body1-regular text-text-neutral-muted">선생님 관리 화면으로 이동할게요</p>}
        </div>
      </div>
      <div className="h-ds-60" />
    </div>
  </Modal>
}
