import { Link } from 'react-router'
import ActionButton from '../../components/common/ActionButton'
import useAcademySettings from '../../hooks/useAcademySettings'
import { useAuthStore } from '../../stores/useAuthStore'
import AcademySettingsEditor from './components/AcademySettingsEditor'

export default function AcademySettingsPage() {
  const user = useAuthStore(state => state.user)
  if (user?.role !== 'DIRECTOR') return <div className="flex flex-col items-start gap-ds-16 p-ds-48">
    <h1 className="text-h2 text-text-neutral-default">학원 설정은 원장만 이용할 수 있어요.</h1>
    <Link to="/main" className="text-label1-medium text-text-brand-strong">홈으로 돌아가기</Link>
  </div>
  return <AcademySettingsContent key={`${user.academyId}:${user.userId}`} academyId={user.academyId} />
}

function AcademySettingsContent({ academyId }: { academyId: number }) {
  const { data, error, reload, isLoading } = useAcademySettings()
  const settings = data?.academyId === academyId ? data : undefined
  return <section className="min-h-full bg-background-neutral-default px-ds-48 py-ds-40 max-sm:px-ds-24">
    <div className="mx-auto w-full max-w-[640px]">
      {settings ? <AcademySettingsEditor initial={settings} /> : <>
        <h1 id="academy-heading" className="text-h1 text-text-neutral-default">학원 설정</h1>
        <div className="mt-[53px] flex flex-col items-start gap-ds-16">
          <p role={error || data ? 'alert' : 'status'} className={error || data ? 'text-body2-regular text-text-accent-red' : 'text-body2-regular text-text-neutral-subtle'}>{error || (data ? '현재 학원의 설정을 확인할 수 없어요. 다시 불러와 주세요.' : '학원 설정을 불러오는 중이에요.')}</p>
          {(error || data) && <ActionButton variant="secondary" className="font-medium!" disabled={isLoading} onClick={reload}>다시 불러오기</ActionButton>}
        </div>
      </>}
    </div>
  </section>
}
