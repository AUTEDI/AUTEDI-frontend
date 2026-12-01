import { useRef, useState, type DragEvent } from 'react'
import monitorIcon from '../../../assets/design-system/icon-monitor.svg'
import qrCodeIcon from '../../../assets/design-system/icon-qr-code.svg'
import uploadIcon from '../../../assets/design-system/upload.svg'
import warningIcon from '../../../assets/design-system/icon-warning.svg'
import ActionButton from '../../../components/common/ActionButton'

export type FileDropzoneProps = {
  /** 고르거나 끌어다 놓은 파일. 형식·크기 검사는 받는 쪽에서 한다(끌어다 놓기는 accept를 거치지 않는다). */
  onFilesSelected: (files: File[]) => void
  onQrUploadClick: () => void
  /** 올리는 중이면 선택·끌어다 놓기를 막고 진행 안내와 취소 버튼을 보여준다. */
  uploading?: boolean
  onCancelUpload?: () => void
  /** 업로드 실패 안내 문구. 있으면 실패 화면과 취소·재업로드 버튼을 보여준다. */
  error?: string
  onDismissError?: () => void
  /** 있으면 재업로드 버튼이 파일을 다시 고르는 대신 이 동작으로 다시 시도한다. */
  onRetry?: () => void
  className?: string
}

// PC·모바일에서 가져오기 카드. 누르거나(PC는 끌어다 놓아도) 고른다.
const sourceCard =
  'flex w-full flex-col items-center justify-center gap-ds-8 rounded-ds-medium border border-dashed border-border-brand-focus p-ds-24 transition-colors hover:bg-ds-blue-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-brand-focus'

// 서버가 페이지 이미지로 바꿀 수 있는 사진 형식만 고르게 한다.
const ACCEPT = 'image/jpeg,image/png'

/** 학습지 사진을 끌어다 놓거나 눌러서 고르는 업로드 영역 */
export default function FileDropzone({
  onFilesSelected,
  onQrUploadClick,
  uploading = false,
  onCancelUpload,
  error,
  onDismissError,
  onRetry,
  className = '',
}: FileDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)

  const openPicker = () => inputRef.current?.click()

  const dropTarget = {
    onDragOver: (event: DragEvent<HTMLDivElement>) => {
      event.preventDefault()
      setDragging(true)
    },
    onDragLeave: (event: DragEvent<HTMLDivElement>) => {
      // 안쪽 요소로 옮겨갈 때 생기는 dragleave는 무시한다.
      if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false)
    },
    onDrop: (event: DragEvent<HTMLDivElement>) => {
      event.preventDefault()
      setDragging(false)
      const files = Array.from(event.dataTransfer.files)
      if (files.length) onFilesSelected(files)
    },
  }
  const dragOutline = dragging ? 'outline-2 outline-offset-[-2px] outline-dashed outline-border-brand-focus' : ''

  const iconBox = (
    <span className="flex size-[64px] items-center justify-center rounded-ds-medium bg-[var(--color-blue-100)]">
      <img src={uploadIcon} alt="" width={48} height={48} />
    </span>
  )

  const fileInput = (
    <input
      ref={inputRef}
      type="file"
      accept={ACCEPT}
      multiple
      hidden
      onChange={(event) => {
        const files = Array.from(event.target.files ?? [])
        // 같은 파일을 다시 골라도 change가 일어나게 비운다.
        event.target.value = ''
        if (files.length) onFilesSelected(files)
      }}
    />
  )

  if (error) {
    return (
      <div
        role="alert"
        {...dropTarget}
        className={`flex flex-col items-center justify-center overflow-clip rounded-ds-large bg-background-neutral-weak px-ds-24 py-[36px] font-sans ${dragOutline} ${className}`}
      >
        {fileInput}
        <div className="flex flex-col items-center gap-ds-24">
          <span className="flex size-[64px] items-center justify-center rounded-ds-medium bg-background-accent-error">
            <img src={warningIcon} alt="" width={43.45} height={35.4} />
          </span>
          <div className="flex flex-col items-center gap-ds-32">
            <div className="flex flex-col items-center gap-ds-8 text-center">
              <p className="text-h3 text-text-neutral-default">이미지 업로드에 실패했어요</p>
              <p className="text-body2-regular text-text-neutral-muted">{error}</p>
            </div>
            <div className="flex justify-center gap-ds-12">
              <ActionButton size="md" variant="secondary" onClick={onDismissError}>
                취소
              </ActionButton>
              <ActionButton size="md" onClick={onRetry ?? openPicker}>
                재업로드
              </ActionButton>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (uploading) {
    return (
      <div
        role="status"
        className={`flex flex-col items-center justify-center gap-ds-24 overflow-clip rounded-ds-large bg-background-brand-weak px-ds-24 py-[36px] font-sans ${className}`}
      >
        {iconBox}
        <div className="flex flex-col items-center gap-ds-32">
          <div className="flex flex-col items-center gap-ds-8 text-center whitespace-nowrap">
            <p className="text-h3 text-text-neutral-default">학습지를 올리고 있어요...</p>
            <p className="text-body2-regular text-text-neutral-muted">잠시만 기다려 주세요.</p>
          </div>
          {onCancelUpload && (
            <ActionButton size="md" variant="secondary" onClick={onCancelUpload}>
              취소
            </ActionButton>
          )}
        </div>
      </div>
    )
  }

  return (
    <div
      className={`flex flex-col items-center justify-center gap-ds-32 overflow-clip rounded-ds-large bg-background-neutral-weak px-ds-24 py-[36px] font-sans ${className}`}
    >
      {fileInput}
      <div className="flex flex-col items-center gap-ds-8 text-center whitespace-nowrap">
        <h2 className="text-h3 text-text-neutral-default">학생의 글을 업로드해주세요</h2>
        <p className="text-body2-regular text-text-neutral-muted">파일을 가져올 기기를 선택해주세요.</p>
      </div>
      <div className="flex w-[508px] max-w-full flex-col gap-ds-20">
        <div {...dropTarget} className={`rounded-ds-medium ${dragOutline}`}>
          <button type="button" onClick={openPicker} className={`${sourceCard} ${dragging ? 'bg-ds-blue-100' : 'bg-ds-gray-50'}`}>
            <span className="flex items-center gap-ds-4">
              <span className="flex p-ds-8">
                <img src={monitorIcon} alt="" width={20} height={20} />
              </span>
              <span className="text-label1-semibold text-text-brand-strong">PC에서 가져오기</span>
            </span>
            <span className="text-caption text-text-neutral-subtle">사진 또는 파일을 선택하거나 끌어다 놓으세요.</span>
          </button>
        </div>
        <button type="button" onClick={onQrUploadClick} className={`${sourceCard} bg-ds-gray-50`}>
          <span className="flex items-center gap-ds-4">
            <span className="flex p-ds-8">
              <img src={qrCodeIcon} alt="" width={20} height={20} />
            </span>
            <span className="text-label1-semibold text-text-brand-strong">모바일에서 가져오기</span>
          </span>
          <span className="text-caption text-text-neutral-subtle">QR 코드를 스캔해 사진 또는 파일을 업로드하세요.</span>
        </button>
      </div>
    </div>
  )
}
