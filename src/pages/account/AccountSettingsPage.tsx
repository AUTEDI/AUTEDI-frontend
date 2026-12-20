import AccountSettingsForm from '../../components/account/AccountSettingsForm'
import ActionButton from '../../components/common/ActionButton'
import useAccountProfile from './useAccountProfile'

export default function AccountSettingsPage() {
  const { data, error, reload } = useAccountProfile()
  return <section className="min-h-full bg-background-neutral-default px-ds-48 py-ds-40 max-sm:px-ds-24">
    <div className="mx-auto flex min-h-[max(760px,calc(100dvh-140px))] w-full max-w-[560px] flex-col">
      <h1 id="account-heading" className="text-h1 text-text-neutral-default">계정 설정</h1>
      {data ? <AccountSettingsForm key={`${data.userId}:${data.academyId}`} user={data} />
        : <div className="mt-[58px] flex flex-col items-start gap-ds-16"><p role={error ? 'alert' : 'status'} className={error ? 'text-body2-regular text-text-accent-red' : 'text-body2-regular text-text-neutral-subtle'}>{error || '계정 정보를 불러오는 중이에요.'}</p>{error && <ActionButton variant="secondary" onClick={reload}>다시 불러오기</ActionButton>}</div>}
    </div>
  </section>
}
