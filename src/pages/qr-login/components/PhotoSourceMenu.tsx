import { useEffect, useRef } from 'react'
import albumIcon from '../../../assets/qr-upload/album.svg'
import cameraIcon from '../../../assets/qr-upload/camera.svg'

export type PhotoSourceMenuProps = {
  onCamera: () => void
  onAlbum: () => void
  onClose: () => void
  className?: string
}

const itemClasses =
  'flex w-full items-center gap-ds-8 px-ds-20 py-ds-12 text-label2-medium text-text-neutral-default active:bg-background-neutral-weak focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-border-brand-focus'

/** 사진 찍기·사진 보관함 중에 고르는 작은 메뉴. 바깥을 누르거나 ESC를 누르면 닫힌다. */
export default function PhotoSourceMenu({ onCamera, onAlbum, onClose, className = '' }: PhotoSourceMenuProps) {
  const ref = useRef<HTMLDivElement>(null)
  const onCloseRef = useRef(onClose)
  useEffect(() => {
    onCloseRef.current = onClose
  })

  useEffect(() => {
    ref.current?.querySelector('button')?.focus({ preventScroll: true })
    function handlePointerDown(event: PointerEvent) {
      if (event.target instanceof Node && !ref.current?.contains(event.target)) onCloseRef.current()
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onCloseRef.current()
    }
    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [])

  return (
    <div
      ref={ref}
      role="group"
      aria-label="사진 가져올 방법"
      className={`absolute z-10 flex w-[180px] flex-col overflow-clip rounded-ds-large border border-solid border-border-neutral-weak bg-background-neutral-default py-[3px] shadow-[0_2px_20px_0_#00000040] ${className}`}
    >
      <button type="button" onClick={onCamera} className={`${itemClasses} border-b border-solid border-border-neutral-weak`}>
        <img src={cameraIcon} alt="" width={16} height={16} />
        사진 찍기
      </button>
      <button type="button" onClick={onAlbum} className={itemClasses}>
        <img src={albumIcon} alt="" width={16} height={16} />
        사진 보관함
      </button>
    </div>
  )
}
