import type { EventSink } from './events'

type Client = ReturnType<typeof import('@amplitude/unified').createInstance>
let ready: Promise<Client> | undefined
const gitBranch: string = import.meta.env.VITE_VERCEL_GIT_COMMIT_REF?.trim() ?? ''

/** 허용된 배포 브랜치에서만 수집한다. 로컬·브랜치 정보 없음·키 없음이면 SDK도 불러오지 않는다. */
export function initializeAnalytics() {
  const apiKey = import.meta.env.VITE_AMPLITUDE_API_KEY?.trim()
  const configuredBranches: string = import.meta.env.VITE_AMPLITUDE_ENABLED_BRANCHES ?? 'main'
  const enabledBranches = configuredBranches.split(',').map(branch => branch.trim()).filter(Boolean)
  if (import.meta.env.DEV || !apiKey || !gitBranch || !enabledBranches.includes(gitBranch) || ready) return
  ready = import('@amplitude/unified').then(async ({ createInstance }) => {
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
    return client
  })
  // 분석 서비스의 실패가 로그인이나 첨삭을 중단하지 않게 한다.
  void ready.catch(() => {})
}

export const trackEvent: EventSink = (event, properties) => {
  if (!ready) return
  void ready.then(client => client.track(event, {
    ...properties,
    environment: import.meta.env.MODE,
    git_branch: gitBranch,
  }).promise).catch(() => {})
}
