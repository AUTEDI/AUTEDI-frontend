import { getRecentWorksheets } from '../../apis/worksheets'
import useScopedRequest from '../../hooks/useScopedRequest'
import { useAuthStore } from '../../stores/useAuthStore'
import HomeWelcome from './components/HomeWelcome'
import RecentCorrections, { RECENT_CORRECTION_LIMIT } from './components/RecentCorrections'
import StartCorrectionCard from './components/StartCorrectionCard'

const loadRecent = (signal: AbortSignal) => getRecentWorksheets({ page: 0, size: RECENT_CORRECTION_LIMIT }, signal)

export default function HomePage() {
  const user = useAuthStore(state => state.user)
  const recent = useScopedRequest('home', 'recent-worksheets', loadRecent)

  return (
    <div className="flex min-h-full w-full min-w-0 flex-col gap-ds-40 bg-background-neutral-default py-ds-40 pr-[calc(clamp(90px,8.333vw,150px)+var(--spacing-48))] pl-ds-48 max-lg:px-ds-48 max-sm:px-ds-24">
      <div className="flex flex-col gap-ds-24">
        {user && <HomeWelcome user={user} />}
        <StartCorrectionCard />
      </div>
      <RecentCorrections items={recent.data?.items ?? []} isLoading={recent.isLoading} error={recent.error} onReload={recent.reload} />
    </div>
  )
}
