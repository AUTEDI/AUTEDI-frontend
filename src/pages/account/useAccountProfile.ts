import { accountProfileQuery } from '../../queries/queries'
import useApiQuery from '../../queries/useApiQuery'

/** 계정 화면에 들어올 때마다 프로필을 다시 확인하되, 캐시가 있으면 먼저 보여준다. */
export default function useAccountProfile() {
  const { data, error, reload } = useApiQuery(accountProfileQuery())
  return { data, error, reload }
}
