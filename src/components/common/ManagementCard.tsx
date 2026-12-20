import type { ReactNode } from 'react'
import { Link } from 'react-router'

type Props = {
  name: string
  description: ReactNode
  to?: string
  label?: string
  muted?: boolean
  descriptionClassName?: string
  /** 카드에 마우스를 올리거나 포커스하면 상세 화면 데이터를 미리 받는다. */
  onPrefetch?: () => void
}

/** 학생·선생님 관리에서 공유하는 프로필 카드. 이동할 대상이 없으면 링크를 만들지 않는다. */
export default function ManagementCard({ name, description, to, label, muted = false, descriptionClassName = 'text-text-neutral-subtle', onPrefetch }: Props) {
  const className = `group flex min-w-0 items-center gap-ds-16 overflow-hidden rounded-ds-large border border-border-neutral-weak bg-background-neutral-weak p-ds-20 ${muted ? 'opacity-50' : ''} ${to ? 'hover:bg-background-neutral-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-brand-focus' : ''}`
  const content = <>
    <span aria-hidden="true" className={`flex size-ds-48 shrink-0 items-center justify-center rounded-ds-full bg-icon-brand-weak text-h3 text-icon-brand-strong ${to ? 'group-hover:bg-icon-brand-muted' : ''}`}>
      {Array.from(name.trim())[0]?.toUpperCase() ?? '?'}
    </span>
    <div className="flex min-w-0 flex-1 flex-col gap-ds-4">
      <h2 className="truncate text-label1-semibold text-text-neutral-default" title={name}>{name}</h2>
      <div className={`flex min-w-0 items-center gap-ds-4 text-label3-medium ${descriptionClassName}`}>{description}</div>
    </div>
  </>
  return to ? <Link to={to} aria-label={label} className={className} onMouseEnter={onPrefetch} onFocus={onPrefetch}>{content}</Link> : <div className={className}>{content}</div>
}
