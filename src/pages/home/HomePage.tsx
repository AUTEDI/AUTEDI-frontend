import { recentWorksheetsQuery } from '../../queries/queries'
import useApiQuery from '../../queries/useApiQuery'
import { useAuthStore } from '../../stores/useAuthStore'
import HomeWelcome from './components/HomeWelcome'
import RecentCorrections from './components/RecentCorrections'
import StartCorrectionCard from './components/StartCorrectionCard'

export default function HomePage() {
  const user = useAuthStore(state => state.user)
  const recent = useApiQuery(recentWorksheetsQuery())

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
