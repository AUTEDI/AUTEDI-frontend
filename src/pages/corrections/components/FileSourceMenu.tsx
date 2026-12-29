import { useEffect, useId, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import monitorIcon from '../../../assets/design-system/icon-monitor.svg'
import qrCodeIcon from '../../../assets/design-system/icon-qr-code.svg'

export type FileSourceMenuProps = {
  onPc: () => void
  onMobile: () => void
  buttonClassName: string
}

/** 파일 추가 버튼과, 누르면 뜨는 PC·모바일 선택 메뉴 */
export default function FileSourceMenu({ onPc, onMobile, buttonClassName }: FileSourceMenuProps) {
  const menuId = useId()
  const rootRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    menuRef.current?.querySelector('button')?.focus({ preventScroll: true })
    const outsideClick = (event: PointerEvent) => {
      if (event.target instanceof Node && !rootRef.current?.contains(event.target)) setOpen(false)
    }
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return
      event.preventDefault()
      setOpen(false)
      triggerRef.current?.focus({ preventScroll: true })
    }
    document.addEventListener('pointerdown', outsideClick)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', outsideClick)
      document.removeEventListener('keydown', escape)
    }
  }, [open])

  const moveFocus = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Tab') {
      setOpen(false)
      return
    }
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return
    event.preventDefault()
    const items = Array.from(event.currentTarget.querySelectorAll('button'))
    const index = items.findIndex((item) => item === document.activeElement)
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 : index + (event.key === 'ArrowDown' ? 1 : -1)
    items[(next + items.length) % items.length].focus()
  }

  const sources = [
    { label: 'PC에서 업로드하기', icon: monitorIcon, onSelect: onPc },
    { label: '모바일로 업로드하기', icon: qrCodeIcon, onSelect: onMobile },
  ]

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen((value) => !value)}
        className={buttonClassName}
      >
        파일 추가
      </button>
      {open && (
        <div
          ref={menuRef}
          id={menuId}
          role="menu"
          aria-label="파일을 가져올 기기"
          onKeyDown={moveFocus}
          className="absolute top-[calc(100%+8px)] left-0 z-10 w-[160px] overflow-hidden rounded-ds-medium border border-solid border-border-neutral-weak bg-background-neutral-default shadow-[0_2px_10px_0_var(--opacity-black-a15)]"
        >
          {sources.map(({ label, icon, onSelect }) => (
            <button
              key={label}
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false)
                triggerRef.current?.focus({ preventScroll: true })
                onSelect()
              }}
              className="flex w-full items-center gap-ds-8 border-solid border-border-neutral-weak px-ds-12 py-ds-10 text-left text-label3-medium whitespace-nowrap text-text-neutral-default not-first:border-t hover:bg-background-neutral-weak focus-visible:bg-background-neutral-weak focus-visible:outline-none"
            >
              {/* 업로드 화면과 같은 아이콘을 글자색으로 칠해 쓴다. */}
              <span
                aria-hidden="true"
                className="size-[16px] shrink-0 bg-current [mask-position:center] [mask-repeat:no-repeat] [mask-size:contain]"
                style={{ maskImage: `url("${icon}")`, WebkitMaskImage: `url("${icon}")` }}
              />
              {label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
