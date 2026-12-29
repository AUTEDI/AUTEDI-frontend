import completedIcon from '../../../assets/design-system/icon-completed.svg'
import ActionButton from '../../../components/common/ActionButton'
import Modal from '../../../components/common/Modal'
import PdfReloadNotice from './PdfReloadNotice'

export type CompleteModalProps = {
  open: boolean
  title: string
  /** 학생 이름. 있으면 제목 앞에 "○○ 학생의"를 붙인다. */
  student: string
  onClose: () => void
  onStartNew: () => void
  onGoHome: () => void
  onSavePdf: () => void
  /** PDF를 만드는 중이면 버튼을 막고 진행 문구를 보여준다. */
  savingPdf: boolean
  /** PDF를 만들지 못했을 때 안내 문구 */
  pdfError: string
  /** 새로고침해야 풀리는 실패면 안내 문구 대신 새로고침 안내와 버튼을 보여준다. */
  pdfNeedsReload: boolean
}

/** 첨삭 완료 버튼을 누르면 뜨는 안내. PDF는 가운데 밑줄 링크로 저장한다. */
export default function CompleteModal({ open, title, student, onClose, onStartNew, onGoHome, onSavePdf, savingPdf, pdfError, pdfNeedsReload }: CompleteModalProps) {
  return (
    <Modal open={open} onClose={onClose} labelledBy="complete-title" variant="confirmation">
      <div className="flex flex-col items-center gap-ds-24 px-ds-48">
        <span className="flex size-[64px] items-center justify-center rounded-ds-medium bg-[var(--color-blue-100)]">
          <img src={completedIcon} alt="" width={48} height={48} />
        </span>
        <div className="flex flex-col items-center gap-ds-16 text-center">
          <h2 id="complete-title" className="text-h3 text-text-neutral-default">
            {student && `${student} 학생의 `}
            {title ? `‘${title}’` : '학습지'}
            <br />
            첨삭이 완성됐어요!
          </h2>
          <button
            type="button"
            disabled={savingPdf}
            onClick={onSavePdf}
            className="text-body1-medium text-text-neutral-muted underline underline-offset-2 hover:text-text-neutral-default disabled:cursor-wait disabled:no-underline"
          >
            {savingPdf ? 'PDF 만드는 중...' : 'PDF 저장하기'}
          </button>
          {pdfNeedsReload && <PdfReloadNotice className="items-center" />}
          {pdfError && !pdfNeedsReload && (
            <p role="alert" className="text-body2-regular text-text-accent-red">
              {pdfError}
            </p>
          )}
        </div>
      </div>
      <div className="flex gap-ds-12 px-ds-48 pt-ds-36 pb-ds-48">
        <ActionButton size="md" variant="secondary" className="flex-1" onClick={onStartNew}>
          새 첨삭 시작
        </ActionButton>
        <ActionButton size="md" className="flex-1" onClick={onGoHome}>
          홈으로 돌아가기
        </ActionButton>
      </div>
    </Modal>
  )
}
