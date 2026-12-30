import warningIcon from '../../../assets/design-system/icon-warning.svg'
import ActionButton from '../../../components/common/ActionButton'
import Modal from '../../../components/common/Modal'

export type GenerationFailedModalProps = {
  open: boolean
  /** 사진 때문에 실패했으면 재시도 대신 재업로드를 안내한다. */
  photoProblem: boolean
  onCancel: () => void
  onRetry: () => void
}

/** AI 첨삭 생성에 실패하면 진행 화면 위에 뜨는 안내. 닫기는 취소와 같다. */
export default function GenerationFailedModal({ open, photoProblem, onCancel, onRetry }: GenerationFailedModalProps) {
  return (
    <Modal open={open} onClose={onCancel} labelledBy="generation-failed-title" variant="confirmation">
      <div className="flex flex-col items-center gap-ds-24 px-ds-48">
        <span aria-hidden="true" className="flex size-[64px] items-center justify-center rounded-ds-medium bg-background-accent-error">
          <img src={warningIcon} alt="" width={43.449} height={35.4} />
        </span>
        <div role="alert" className="flex flex-col gap-ds-8 text-center">
          <h2 id="generation-failed-title" className="text-h3 text-text-neutral-default">첨삭에 실패했어요</h2>
          <p className="text-body1-regular break-keep text-text-neutral-subtle">
            {photoProblem ? '영문을 인식할 수 있는 사진을 올려주세요.' : '이전 화면으로 돌아가거나 다시 시도해주세요.'}
          </p>
        </div>
      </div>
      <div className="flex gap-ds-12 px-ds-48 pt-ds-36 pb-ds-48">
        <ActionButton size="md" variant="secondary" className="flex-1" onClick={onCancel}>
          취소
        </ActionButton>
        <ActionButton size="md" className="flex-1" onClick={onRetry}>
          {photoProblem ? '재업로드' : '재시도'}
        </ActionButton>
      </div>
    </Modal>
  )
}
