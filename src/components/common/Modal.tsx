import { useEffect, useRef, type ReactNode } from 'react'
import closeIcon from '../../assets/design-system/modal-close.svg'
import studentCloseIcon from '../../assets/students/modal-close.svg'

export type ModalProps = {
  open: boolean
  onClose: () => void
  /** 화면 읽기 프로그램이 읽는 모달 제목 요소의 id */
  labelledBy: string
  /** 제목을 넘기면 제목·닫기 버튼을 같은 줄에 표시한다. */
  title?: string
  titleClassName?: string
  /** 학생 관리의 확인형 모달: 닫기 버튼만 위에 두고 제목은 본문에서 가운데 정렬한다. */
  variant?: 'default' | 'confirmation'
  closeDisabled?: boolean
  /** false면 배경을 어둡게 하지 않는다. */
  dimmed?: boolean
  children: ReactNode
}

/** 가운데 뜨는 520px 모달. 오른쪽 위 닫기 버튼·ESC·바깥 클릭으로 닫는다. <dialog>라 포커스가 모달 안에 머문다. */
export default function Modal({ open, onClose, labelledBy, title, titleClassName = '', variant = 'default', closeDisabled = false, dimmed = true, children }: ModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const confirmation = variant === 'confirmation'
  const studentModal = Boolean(title) || confirmation

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={labelledBy}
      onKeyDown={(event) => {
        // 확인창 ↔ 입력창을 전환해도 브라우저가 dialog 자체를 닫지 않도록 한다.
        // Select 등 자식이 이미 처리한 Esc는 그대로 둔다.
        if (event.key !== 'Escape' || event.defaultPrevented || event.nativeEvent.isComposing) return
        event.preventDefault()
        event.stopPropagation()
        if (!closeDisabled) onClose()
      }}
      onCancel={(event) => {
        event.preventDefault()
        if (!closeDisabled) onClose()
      }}
      onClick={(event) => {
        if (!closeDisabled && event.target === event.currentTarget) onClose()
      }}
      className={`m-auto w-[520px] max-w-[calc(100vw-32px)] rounded-ds-large bg-background-neutral-default p-0 font-sans ${studentModal ? 'max-h-[calc(100dvh-32px)] overflow-y-auto' : 'overflow-clip'} ${!dimmed ? 'backdrop:bg-transparent' : studentModal ? 'backdrop:bg-[var(--opacity-black-a50)] backdrop:opacity-[0.48]' : 'backdrop:bg-black/40'}`}
    >
      <div className={confirmation ? 'flex items-center justify-end px-ds-48 pt-ds-32 pb-ds-12' : title ? 'flex items-center justify-between px-ds-48 pt-ds-36 pb-ds-12' : 'flex justify-end px-ds-24 pt-ds-24 pb-ds-12'}>
        {title && !confirmation && <h2 id={labelledBy} className={`text-h2 text-text-neutral-default ${titleClassName}`}>{title}</h2>}
        <button type="button" aria-label="닫기" disabled={closeDisabled} onClick={onClose} className="flex size-ds-24 items-center justify-center rounded-[4px] hover:bg-background-neutral-weak disabled:cursor-not-allowed disabled:opacity-50">
          <img src={studentModal ? studentCloseIcon : closeIcon} alt="" />
        </button>
      </div>
      {children}
    </dialog>
  )
}
