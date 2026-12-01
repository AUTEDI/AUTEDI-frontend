import { useAuthStore } from '../stores/useAuthStore'
import type { EventSink } from './events'

type Client = ReturnType<typeof import('@amplitude/unified').createInstance>
type Identity = { userId: string; displayName: string; academyName: string; name: string }
type AnalyticsClient = { client: Client; syncIdentity: (identity: Identity | null) => void }
let ready: Promise<AnalyticsClient> | undefined
const gitBranch: string = import.meta.env.VITE_VERCEL_GIT_COMMIT_REF?.trim() ?? ''

function identityFor({ accessToken, user }: ReturnType<typeof useAuthStore.getState>): Identity | null {
  if (!accessToken || !user || !Number.isSafeInteger(user.userId) || user.userId < 1) return null
  return {
    userId: `autedi-user-${user.userId}`,
    displayName: `${user.academyName} | ${user.name}`,
    academyName: user.academyName,
    name: user.name,
  }
}

/** 허용된 배포 브랜치에서만 수집한다. 로컬·브랜치 정보 없음·키 없음이면 SDK도 불러오지 않는다. */
export function initializeAnalytics() {
  const apiKey = import.meta.env.VITE_AMPLITUDE_API_KEY?.trim()
  const configuredBranches: string = import.meta.env.VITE_AMPLITUDE_ENABLED_BRANCHES ?? 'main'
  const enabledBranches = configuredBranches.split(',').map(branch => branch.trim()).filter(Boolean)
  if (import.meta.env.DEV || !apiKey || !gitBranch || !enabledBranches.includes(gitBranch) || ready) return
  const initialIdentity = identityFor(useAuthStore.getState())
  ready = import('@amplitude/unified').then(async ({ createInstance, Identify }) => {
    const client = createInstance()
    // 필요한 이벤트만 직접 기록한다. 화면 녹화·실험·가이드 플러그인은 초기화하지 않는다.
    // Unified 1.2.4는 항상 인자 세 개를 Browser SDK에 넘기므로 설정은 세 번째에 둔다.
    await client.init(apiKey, undefined, {
      serverZone: import.meta.env.VITE_AMPLITUDE_SERVER_ZONE === 'EU' ? 'EU' : 'US',
      autocapture: false,
      defaultTracking: false,
      fetchRemoteConfig: false,
      trackingOptions: { ipAddress: false },
    }).promise
    let previousKey: string | undefined
    function syncIdentity(identity: Identity | null) {
      const key = JSON.stringify(identity)
      if (key === previousKey) return
      // 이전 로그인 정보가 SDK에 남아 있거나 계정이 바뀌면 익명 기기도 새로 분리한다.
      const previousUserId = client.getUserId()
      if (previousUserId && previousUserId !== identity?.userId) client.reset()
      if (identity) {
        client.setUserId(identity.userId)
        const properties = new Identify()
          .set('display_name', identity.displayName)
          .set('academy_name', identity.academyName)
          .set('name', identity.name)
        void client.identify(properties, { user_id: identity.userId, device_id: client.getDeviceId() }).promise.catch(() => {})
      }
      previousKey = key
    }
    syncIdentity(initialIdentity)
    return { client, syncIdentity }
  })
  const initialization = ready
  useAuthStore.subscribe((state, previous) => {
    if (state.user === previous.user && Boolean(state.accessToken) === Boolean(previous.accessToken)) return
    const identity = identityFor(state)
    void initialization.then(({ syncIdentity }) => syncIdentity(identity)).catch(() => {})
  })
  // 분석 서비스의 실패가 로그인이나 첨삭을 중단하지 않게 한다.
  void ready.catch(() => {})
}

export const trackEvent: EventSink = (event, properties) => {
  if (!ready) return
  // SDK 로딩 중 로그인·로그아웃되어도 이벤트가 발생한 시점의 계정에 기록한다.
  const identity = identityFor(useAuthStore.getState())
  void ready.then(({ client, syncIdentity }) => {
    syncIdentity(identity)
    return client.track(event, {
      ...properties,
      environment: import.meta.env.MODE,
      git_branch: gitBranch,
    }, { user_id: identity?.userId, device_id: client.getDeviceId() }).promise
  }).catch(() => {})
}
