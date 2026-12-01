import { useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import moreIcon from '../../../assets/students/memo-more.svg'
import deleteIcon from '../../../assets/students/memo-delete.svg'
import type { StudentMemo } from '../../../types/student'

type Props = { memo: StudentMemo; canDelete: boolean; disabled: boolean; onDelete: (memo: StudentMemo) => void }
type Menu = { memo: StudentMemo; left: number; top: number }

function memoDate(value: string) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '' : new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', year: 'numeric', month: 'numeric', day: 'numeric' }).format(date)
}

export default function StudentMemoItem({ memo, canDelete, disabled, onDelete }: Props) {
  const menuId = useId()
  const triggerRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const deleteRef = useRef<HTMLButtonElement>(null)
  const [menu, setMenu] = useState<Menu | null>(null)
  const isOpen = Boolean(menu && menu.memo === memo && canDelete && !disabled)

  useEffect(() => {
    if (!isOpen) return
    deleteRef.current?.focus({ preventScroll: true })
    function outsideClick(event: PointerEvent) {
      if (event.target instanceof Node && !triggerRef.current?.contains(event.target) && !menuRef.current?.contains(event.target)) setMenu(null)
    }
    function escape(event: KeyboardEvent) {
      if (event.key !== 'Escape' || event.defaultPrevented) return
      event.preventDefault()
      setMenu(null)
      triggerRef.current?.focus({ preventScroll: true })
    }
    function dismiss() { setMenu(null) }
    document.addEventListener('pointerdown', outsideClick)
    document.addEventListener('keydown', escape)
    window.addEventListener('resize', dismiss)
    window.addEventListener('scroll', dismiss, true)
    return () => {
      document.removeEventListener('pointerdown', outsideClick)
      document.removeEventListener('keydown', escape)
      window.removeEventListener('resize', dismiss)
      window.removeEventListener('scroll', dismiss, true)
    }
  }, [isOpen])

  function openMenu() {
    if (!canDelete || disabled) return
    const rect = triggerRef.current?.getBoundingClientRect()
    if (!rect) return
    const height = 38, width = 160, gap = 4, edge = 8
    const left = Math.max(edge, Math.min(rect.right - width, window.innerWidth - width - edge))
    const above = rect.top - height - gap
    const top = above >= edge ? above : Math.max(edge, Math.min(rect.bottom + gap, window.innerHeight - height - edge))
    setMenu({ memo, left, top })
  }

  return <li className="flex items-center gap-ds-8 rounded-ds-medium bg-background-neutral-weak p-ds-20">
    <div className="flex min-w-0 flex-1 flex-col gap-ds-4">
      <p className="whitespace-pre-wrap break-words text-label1-medium text-text-neutral-default">{memo.content}</p>
      <p className="break-words text-label2-medium text-ds-gray-400">{memo.authorName} · <time dateTime={memo.createdAt}>{memoDate(memo.createdAt)}</time></p>
    </div>
    {canDelete && <button ref={triggerRef} type="button" aria-label={`${memo.authorName}의 지도 메모 더보기`} aria-haspopup="menu" aria-expanded={isOpen} aria-controls={isOpen ? menuId : undefined} disabled={disabled} onClick={() => isOpen ? setMenu(null) : openMenu()} onKeyDown={event => {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') { event.preventDefault(); openMenu() }
    }} className="relative size-ds-16 shrink-0 cursor-pointer rounded-[4px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-border-brand-focus disabled:cursor-not-allowed disabled:opacity-50">
      <img src={moreIcon} alt="" className="absolute top-[6.71px] left-[1.375px] max-w-none" />
    </button>}
    {/* 스크롤 목록의 첫 메모에서도 메뉴가 잘리지 않게 본문 위에 띄운다. */}
    {isOpen && menu && createPortal(<div ref={menuRef} id={menuId} role="menu" aria-label="지도 메모 작업" className="fixed z-30 w-[160px] overflow-hidden rounded-ds-medium border border-border-neutral-weak bg-background-neutral-default font-sans hover:border-border-neutral-default has-[:focus-visible]:border-border-neutral-default" style={{ left: menu.left, top: menu.top }} onBlur={event => {
      if (!event.currentTarget.contains(event.relatedTarget) && event.relatedTarget !== triggerRef.current) setMenu(null)
    }} onKeyDown={event => {
      if (event.key === 'Tab') {
        setMenu(null)
        triggerRef.current?.focus({ preventScroll: true })
      } else if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
        event.preventDefault()
        deleteRef.current?.focus({ preventScroll: true })
      }
    }}>
      <button ref={deleteRef} type="button" role="menuitem" onClick={() => {
        setMenu(null)
        triggerRef.current?.focus({ preventScroll: true })
        onDelete(memo)
      }} className="flex w-full cursor-pointer items-center gap-ds-4 px-ds-12 py-ds-10 text-left text-label3-medium text-text-neutral-default hover:gap-ds-8 hover:bg-background-neutral-subtle focus-visible:gap-ds-8 focus-visible:bg-background-neutral-subtle focus-visible:outline-none">
        <img src={deleteIcon} alt="" className="shrink-0" />삭제하기
      </button>
    </div>, document.body)}
  </li>
}
