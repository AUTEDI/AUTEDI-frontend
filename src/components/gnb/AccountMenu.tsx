import { useState, type Ref } from 'react'
import settingsIcon from '../../assets/account/settings.svg'
import schoolIcon from '../../assets/account/school.svg'
import helpIcon from '../../assets/account/help.svg'
import logoutIcon from '../../assets/account/logout.svg'
import type { AuthUser } from '../../types/auth'

export type AccountMenuActions = {
  onAccountSettings?: () => void
  onAcademySettings?: () => void
  onHelp?: () => void
  onLogout?: () => void
  isLoggingOut?: boolean
  logoutError?: string
}

type AccountMenuProps = AccountMenuActions & {
  id: string
  user: AuthUser
  ref?: Ref<HTMLDivElement>
  onClose: () => void
}

const menuItemClasses = 'flex w-full cursor-pointer items-center gap-ds-8 rounded-[4px] text-left text-label2-medium text-text-neutral-subtle hover:text-text-neutral-default focus-visible:text-text-neutral-default focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-border-brand-focus disabled:cursor-not-allowed disabled:opacity-50'

export default function AccountMenu({ id, user, ref, onClose, onAccountSettings, onAcademySettings, onHelp, onLogout, isLoggingOut = false, logoutError = '' }: AccountMenuProps) {
  const [notice, setNotice] = useState('')
  const roleLabel = user.role === 'DIRECTOR' ? '원장님' : user.role === 'TEACHER' ? '선생님' : ''
  const initial = Array.from(user.name.trim())[0]?.toLocaleUpperCase() ?? ''
  const items = [
    { label: '계정 설정', icon: settingsIcon, action: onAccountSettings },
    ...(user.role === 'DIRECTOR' ? [{ label: '학원 설정', icon: schoolIcon, action: onAcademySettings }] : []),
    { label: '도움말', icon: helpIcon, action: onHelp },
  ]

  function activate(label: string, action?: () => void) {
    if (action) {
      onClose()
      action()
    } else setNotice(`${label}은 준비 중이에요.`)
  }

  return <div
    ref={ref}
    id={id}
    role="dialog"
    aria-label="계정 메뉴"
    className="absolute top-[calc(100%+1px)] right-0 flex w-[240px] max-w-[calc(100vw-32px)] flex-col gap-ds-20 rounded-ds-large bg-background-neutral-default p-ds-24 shadow-[0_10px_30px_0_var(--opacity-black-a15)] ring-1 ring-border-neutral-weak ring-inset"
  >
    <div className="flex min-w-0 items-center gap-ds-12">
      <span aria-hidden="true" className="flex size-ds-36 shrink-0 items-center justify-center rounded-ds-full bg-icon-brand-weak text-body1-medium text-icon-brand-strong">{initial}</span>
      <div className="flex min-w-0 flex-1 flex-col">
        <p title={`${user.name} ${roleLabel}`.trim()} className="truncate text-label2-semibold text-text-neutral-default">{user.name}{roleLabel && ` ${roleLabel}`}</p>
        <p title={user.email} className="truncate text-caption text-text-neutral-subtle">{user.email}</p>
      </div>
    </div>
    <hr className="w-full border-0 border-t border-background-neutral-subtle" />
    {items.map(item => <button key={item.label} type="button" className={menuItemClasses} onClick={() => activate(item.label, item.action)}>
      <span aria-hidden="true" className="size-ds-16 shrink-0 bg-current mask-center mask-no-repeat" style={{ maskImage: `url("${item.icon}")` }} />
      {item.label}
    </button>)}
    <button type="button" disabled={!onLogout || isLoggingOut} aria-busy={isLoggingOut || undefined} className={menuItemClasses} onClick={onLogout}>
      <span aria-hidden="true" className="size-ds-16 shrink-0 bg-current mask-center mask-no-repeat" style={{ maskImage: `url("${logoutIcon}")` }} />
      {isLoggingOut ? '로그아웃 중…' : '로그아웃'}
    </button>
    {logoutError ? <p role="alert" className="break-words text-caption text-text-accent-red">{logoutError}</p>
      : notice && <p role="status" className="text-caption text-text-neutral-subtle">{notice}</p>}
  </div>
}
