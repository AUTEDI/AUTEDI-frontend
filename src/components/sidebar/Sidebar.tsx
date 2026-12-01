import { useId, useState, type ComponentPropsWithRef } from 'react'
import { Link, type To } from 'react-router'
import logo from '../../assets/design-system/sidebar-logo.svg'
import toggleIcon from '../../assets/design-system/sidebar-toggle.svg'
import SidebarItem from './SidebarItem'
import { sidebarItems, type SidebarMenuItem } from './sidebarItems'

export type SidebarProps = Omit<ComponentPropsWithRef<'aside'>, 'children'> & {
  items?: readonly SidebarMenuItem[]
  collapsed?: boolean
  defaultCollapsed?: boolean
  onCollapsedChange?: (collapsed: boolean) => void
  logoTo?: To
}

const focusClasses = 'rounded-ds-small focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-border-brand-focus'
const labelTransitionClasses = 'pointer-events-none absolute inset-y-0 left-ds-32 flex items-center whitespace-nowrap transition-opacity duration-200 ease-out motion-reduce:transition-none'

// 로고 아이콘(28px)은 크기가 고정이라, 화면 폭에 따라 줄어드는 간격(left-ds-32) 대신 고정 위치에 글자를 둔다.
const logoLabelClasses = labelTransitionClasses.replace('left-ds-32', 'left-[32px]')

export default function Sidebar({
  items = sidebarItems,
  collapsed,
  defaultCollapsed = false,
  onCollapsedChange,
  logoTo = '/main',
  className = '',
  'aria-label': ariaLabel = '사이드바',
  ...props
}: SidebarProps) {
  const navigationId = useId()
  const [internalCollapsed, setInternalCollapsed] = useState(defaultCollapsed)
  const isCollapsed = collapsed ?? internalCollapsed
  const toggleLabel = isCollapsed ? '사이드바 펼치기' : '사이드바 접기'

  function toggleCollapsed() {
    const nextCollapsed = !isCollapsed
    if (collapsed === undefined) setInternalCollapsed(nextCollapsed)
    onCollapsedChange?.(nextCollapsed)
  }

  return (
    <aside
      {...props}
      aria-label={ariaLabel}
      data-collapsed={isCollapsed}
      className={[
        'flex h-dvh shrink-0 flex-col bg-background-neutral-weak font-sans transition-[width] duration-300 ease-in-out motion-reduce:transition-none',
        isCollapsed ? 'w-ds-sidebar-folded' : 'w-ds-sidebar-expanded',
        className,
      ].join(' ')}
    >
      {/*
        접힘·펼침과 상관없이 왼쪽 여백만 같게 두어 아래 토글·메뉴 아이콘과 같은 선에 선다(상태마다 여백이 달라 움찔거렸다).
        오른쪽 여백은 두지 않는다. 접힌 폭(72px)에서 양쪽 24px을 빼면 로고(28px)보다 좁아져 로고가 줄어들거나 잘린다.
      */}
      <div className="flex h-ds-60 shrink-0 items-center pl-ds-24">
        <Link to={logoTo} aria-label="AUTEDI 홈으로 이동" title={isCollapsed ? 'AUTEDI' : undefined} className={`relative inline-flex w-full min-w-0 items-center overflow-hidden hover:opacity-80 ${focusClasses}`}>
          <img src={logo} alt="" width="28" height="28" className="size-[28px] max-w-none shrink-0" />
          <span aria-hidden="true" className={`font-brand text-[22px] leading-[1.5] font-extrabold text-text-brand-strong ${logoLabelClasses} ${isCollapsed ? 'opacity-0' : 'opacity-100'}`}>AUTEDI</span>
        </Link>
      </div>
      <div className="flex min-h-0 flex-1 flex-col px-ds-24 py-ds-16">
        <button
          type="button"
          aria-label={toggleLabel}
          title={toggleLabel}
          aria-expanded={!isCollapsed}
          aria-controls={navigationId}
          className={`inline-flex size-ds-24 shrink-0 cursor-pointer items-center justify-center hover:bg-background-neutral-subtle ${focusClasses}`}
          onClick={toggleCollapsed}
        >
          <img src={toggleIcon} alt="" width="19.6" height="15.1" className="max-w-none" />
        </button>
        <nav id={navigationId} aria-label="주 메뉴" className="mt-ds-24 min-h-0 w-[calc(100%+var(--spacing-16))] flex-1 self-center overflow-x-hidden overflow-y-auto p-ds-8">
          <ul className="flex flex-col gap-ds-32">
            {items.map(({ id, label, ...item }) => (
              <li key={id} className="shrink-0">
                <SidebarItem {...item} collapsed={isCollapsed}>{label}</SidebarItem>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </aside>
  )
}
