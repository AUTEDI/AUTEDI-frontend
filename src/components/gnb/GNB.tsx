import { useEffect, useId, useRef, useState, type ComponentPropsWithRef } from 'react'
import type { AuthUser } from '../../types/auth'
import AccountMenu, { type AccountMenuActions } from './AccountMenu'

export type GNBProps = Omit<ComponentPropsWithRef<'header'>, 'children'> & AccountMenuActions & {
  academyName?: string
  userName?: string
  user?: AuthUser | null
}

/** 이름의 첫 글자. 한자 확장·이모지처럼 두 코드 단위로 된 글자도 반으로 자르지 않게 문자소(보이는 글자) 단위로 자른다. */
function firstCharacter(name: string) {
  const trimmed = name.trim()
  if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
    return new Intl.Segmenter('ko', { granularity: 'grapheme' }).segment(trimmed)[Symbol.iterator]().next().value?.segment ?? ''
  }
  return Array.from(trimmed)[0] ?? ''
}

export default function GNB({
  academyName = '학원명',
  userName = '접속자명',
  user,
  onAccountSettings,
  onAcademySettings,
  onHelp,
  onLogout,
  isLoggingOut,
  logoutError,
  className = '',
  'aria-label': ariaLabel = '사용자 정보',
  ...props
}: GNBProps) {
  const menuId = useId()
  const rootRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const isOpen = open && Boolean(user)
  const academy = user?.academyName ?? academyName
  const name = user?.name ?? userName

  useEffect(() => {
    if (!isOpen) return
    menuRef.current?.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus()
    function handleOutsideClick(event: PointerEvent) {
      if (event.target instanceof Node && !rootRef.current?.contains(event.target)) setOpen(false)
    }
    function handleEscape(event: KeyboardEvent) {
      if (event.key !== 'Escape' || event.defaultPrevented) return
      event.preventDefault()
      setOpen(false)
      triggerRef.current?.focus()
    }
    document.addEventListener('pointerdown', handleOutsideClick)
    document.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('pointerdown', handleOutsideClick)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [isOpen])

  function closeMenu() {
    setOpen(false)
    triggerRef.current?.focus()
  }

  return (
    <header
      {...props}
      aria-label={ariaLabel}
      className={`sticky top-0 z-20 flex h-ds-60 w-full shrink-0 items-center justify-end border-b border-solid border-border-neutral-weak bg-background-neutral-default px-ds-32 font-sans ${className}`}
    >
      <div ref={rootRef} className="relative flex min-w-0 max-w-full items-center self-stretch" onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false)
      }}>
        <button ref={triggerRef} type="button" disabled={!user} aria-label={`${academy} | ${name} 계정 메뉴`} aria-haspopup="dialog" aria-expanded={isOpen} aria-controls={isOpen ? menuId : undefined} onClick={() => setOpen(value => !value)} className="flex min-w-0 max-w-full cursor-pointer items-center gap-ds-8 rounded-[4px] text-text-neutral-subtle focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-border-brand-focus disabled:cursor-default">
          <span aria-hidden="true" className="flex size-ds-24 shrink-0 items-center justify-center overflow-clip rounded-ds-full bg-icon-brand-weak text-caption text-icon-brand-strong">
            {firstCharacter(name)}
          </span>
          <span className="flex min-w-0 items-center gap-ds-4 text-label2-medium">
            <span className="min-w-0 truncate" title={academy}>
              <span className="sr-only">학원: </span>
              {academy}
            </span>
            <span aria-hidden="true" className="shrink-0">|</span>
            <span className="min-w-0 truncate" title={name}>
              <span className="sr-only">접속자: </span>
              {name}
            </span>
          </span>
        </button>
        {isOpen && user && <AccountMenu id={menuId} ref={menuRef} user={user} onClose={closeMenu} onAccountSettings={onAccountSettings} onAcademySettings={onAcademySettings} onHelp={onHelp} onLogout={onLogout} isLoggingOut={isLoggingOut} logoutError={logoutError} />}
      </div>
    </header>
  )
}
