import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import arrowIcon from '../../../assets/design-system/tool-arrow.svg'
import moreIcon from '../../../assets/students/memo-more.svg'
import trashIcon from '../../../assets/students/memo-delete.svg'

export type FeedbackTone = 'correction' | 'suggestion'

export type FeedbackCardProps = {
  /** 오류 수정은 빨강, 개선 제안은 파랑 배경 아이콘 칸 */
  tone: FeedbackTone
  icon: { src: string; width: number; height: number }
  /** 윗줄(→ 뒤 문장). 접혀 있으면 한 줄로 자른다. */
  title: string
  /** 아랫줄(영역 이름이나 첨삭 유형) */
  subtitle: string
  /** 화면 읽기용으로 윗줄 뒤에 덧붙이는 말 */
  srSuffix?: string
  /** 접혀 있을 때 윗줄을 한 줄로 자르지 않고 펼치면 전체를 보여준다(본문이 따로 없는 카드). */
  wrapTitleWhenExpanded?: boolean
  expanded: boolean
  /** 다른 첨삭을 고른 동안 흐리게 보인다. */
  dimmed?: boolean
  busy?: boolean
  onToggle: () => void
  /** 더보기(⋮) 메뉴의 삭제하기. 없거나 readOnly면 더보기 버튼을 숨긴다. */
  onDelete?: () => void
  readOnly?: boolean
  /** 더보기 버튼·메뉴의 접근성 이름에 쓰는 첨삭 이름 */
  menuLabel: string
  /** 펼쳤을 때 아래에 보이는 내용 */
  children?: ReactNode
}

/** AI 첨삭과 수기 첨삭이 함께 쓰는 카드. 누르면 펼쳐지고, ⋮을 누르면 삭제하기 메뉴가 뜬다. */
export default function FeedbackCard({
  tone,
  icon,
  title,
  subtitle,
  srSuffix = '',
  wrapTitleWhenExpanded = false,
  expanded,
  dimmed = false,
  busy = false,
  onToggle,
  onDelete,
  readOnly = false,
  menuLabel,
  children,
}: FeedbackCardProps) {
  const cardRef = useRef<HTMLElement>(null)
  // 사진에서 표시를 눌러 펼쳐져도 카드가 보이도록 목록을 스크롤한다.
  useEffect(() => {
    if (expanded) cardRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [expanded])
  const wrapTitle = wrapTitleWhenExpanded && expanded

  return (
    <article
      ref={cardRef}
      className={`flex flex-col gap-ds-20 rounded-ds-medium border border-solid border-border-neutral-default bg-background-neutral-default px-ds-16 pt-ds-12 pb-ds-16 ${
        dimmed ? 'opacity-60' : ''
      } ${expanded ? '' : 'transition-colors hover:bg-background-neutral-weak'}`}
    >
      <div className="flex w-full items-center gap-ds-16">
        <button type="button" aria-expanded={expanded} onClick={onToggle} className="flex min-w-px flex-1 items-center gap-ds-16 text-left">
          <span
            className={`flex size-[32px] shrink-0 items-center justify-center rounded-ds-small ${
              tone === 'correction' ? 'bg-background-accent-red-weak' : 'bg-background-brand-weak'
            }`}
          >
            <img src={icon.src} alt="" width={icon.width} height={icon.height} />
          </span>
          <span className="flex min-w-px flex-1 flex-col">
            <span className={`flex min-w-px gap-ds-4 ${wrapTitle ? 'items-start' : 'items-center'}`}>
              <span aria-hidden="true" className={`flex size-ds-16 shrink-0 items-center justify-center ${wrapTitle ? 'mt-[5px]' : ''}`}>
                <img src={arrowIcon} alt="" width={11.75} height={10.44} />
              </span>
              <span className={`min-w-px flex-1 text-body1-medium text-text-neutral-default ${wrapTitle ? 'whitespace-pre-wrap break-words' : 'truncate'}`}>{title}</span>
            </span>
            <span className="text-label3-medium text-text-neutral-subtle">
              {subtitle}
              {srSuffix && <span className="sr-only">{srSuffix}</span>}
            </span>
          </span>
        </button>
        {onDelete && !readOnly && <MoreMenu label={menuLabel} disabled={busy} onDelete={onDelete} />}
      </div>

      {expanded && children}
    </article>
  )
}

type MenuPosition = { left: number; top: number }

/** ⋮ 버튼과 삭제하기 메뉴. 스크롤 목록 맨 위 카드에서도 잘리지 않게 본문 위에 띄운다. */
function MoreMenu({ label, disabled, onDelete }: { label: string; disabled: boolean; onDelete: () => void }) {
  const menuId = useId()
  const triggerRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const deleteRef = useRef<HTMLButtonElement>(null)
  const [position, setPosition] = useState<MenuPosition | null>(null)
  const isOpen = position !== null && !disabled

  useEffect(() => {
    if (!isOpen) return
    deleteRef.current?.focus({ preventScroll: true })
    const outsideClick = (event: PointerEvent) => {
      if (event.target instanceof Node && !triggerRef.current?.contains(event.target) && !menuRef.current?.contains(event.target)) setPosition(null)
    }
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return
      event.preventDefault()
      setPosition(null)
      triggerRef.current?.focus({ preventScroll: true })
    }
    const dismiss = () => setPosition(null)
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

  const open = () => {
    if (disabled) return
    const rect = triggerRef.current?.getBoundingClientRect()
    if (!rect) return
    // 디자인: 메뉴 오른쪽 끝을 ⋮ 오른쪽에 맞추고, 아래 끝이 ⋮ 위 14px에 오도록 띄운다. 위에 자리가 없으면 아래로 연다.
    const height = 38, width = 160, gap = 14, edge = 8
    const left = Math.max(edge, Math.min(rect.right - width + 4, window.innerWidth - width - edge))
    const above = rect.top - height - gap
    const top = above >= edge ? above : Math.max(edge, Math.min(rect.bottom + 4, window.innerHeight - height - edge))
    setPosition({ left, top })
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-label={`${label} 더보기`}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-controls={isOpen ? menuId : undefined}
        disabled={disabled}
        onClick={() => (isOpen ? setPosition(null) : open())}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault()
            open()
          }
        }}
        className="flex size-ds-16 shrink-0 cursor-pointer items-center justify-center rounded-[4px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-border-brand-focus disabled:cursor-not-allowed disabled:opacity-50"
      >
        {/* 가로 점 세 개 그림을 세로로 돌려 쓴다. */}
        <img src={moreIcon} alt="" width={13.167} height={2.5} className="max-w-none rotate-90" />
      </button>
      {isOpen &&
        createPortal(
          <div
            ref={menuRef}
            id={menuId}
            role="menu"
            aria-label={`${label} 작업`}
            className="fixed z-30 w-[160px] overflow-hidden rounded-ds-medium border border-solid border-border-neutral-weak bg-background-neutral-default font-sans shadow-[0_2px_10px_0_var(--opacity-black-a15)]"
            style={{ left: position.left, top: position.top }}
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget) && event.relatedTarget !== triggerRef.current) setPosition(null)
            }}
            onKeyDown={(event) => {
              if (event.key === 'Tab') {
                setPosition(null)
                triggerRef.current?.focus({ preventScroll: true })
              } else if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
                event.preventDefault()
                deleteRef.current?.focus({ preventScroll: true })
              }
            }}
          >
            <button
              ref={deleteRef}
              type="button"
              role="menuitem"
              onClick={() => {
                setPosition(null)
                triggerRef.current?.focus({ preventScroll: true })
                onDelete()
              }}
              className="flex w-full cursor-pointer items-center gap-ds-4 px-ds-12 py-ds-10 text-left text-label3-medium text-text-neutral-default hover:bg-background-neutral-weak focus-visible:bg-background-neutral-weak focus-visible:outline-none"
            >
              <img src={trashIcon} alt="" width={16} height={16} className="shrink-0" />
              삭제하기
            </button>
          </div>,
          document.body,
        )}
    </>
  )
}
