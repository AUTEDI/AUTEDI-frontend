import { invitationQuery } from '../../queries/queries'
import useApiQuery from '../../queries/useApiQuery'

export default function useInvitation(token: string) {
  const missing = !token.trim()
  const { data, error, isLoading, reload } = useApiQuery(invitationQuery(token))
  return {
    data: missing ? undefined : data,
    error: missing ? '올바른 초대 링크가 아니에요. 초대 메일의 가입 링크로 다시 접속해주세요.' : error,
    isLoading: !missing && isLoading,
    reload,
  }
}
