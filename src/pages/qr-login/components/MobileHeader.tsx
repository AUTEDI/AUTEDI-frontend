import logo from '../../../assets/qr-upload/logo.svg'

/** 휴대폰 화면 위의 로고와 학원 이름. 로그인 전에는 학원 이름을 비워 둔다. */
export default function MobileHeader({ academyName, avatar = false }: { academyName?: string; avatar?: boolean }) {
  return (
    <header className={`flex shrink-0 items-center justify-between gap-ds-16 px-ds-20 ${avatar ? 'h-[60px]' : 'h-[56px]'}`}>
      <div className="flex shrink-0 items-center gap-[6px]">
        <img src={logo} alt="" width={36} height={36} />
        <p className="font-brand text-[20px] leading-[30px] font-extrabold text-text-brand-strong">AUTEDI</p>
      </div>
      {academyName && (
        <div className="flex min-w-0 items-center gap-ds-8">
          {avatar && <span aria-hidden="true" className="size-[24px] shrink-0 rounded-ds-full bg-background-brand-subtle" />}
          <p className="truncate text-label3-medium text-text-neutral-muted">{academyName}</p>
        </div>
      )}
    </header>
  )
}
