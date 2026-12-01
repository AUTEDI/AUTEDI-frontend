import { Link, useNavigate, useSearchParams } from 'react-router'
import ActionButton from '../../components/common/ActionButton'
import AuthLayout from '../../layouts/AuthLayout'
import { LOGIN_SUPPORT } from '../login/constants'
import SignupForm from './SignupForm'
import useInvitation from './useInvitation'

export default function SignupPage() {
  const [params] = useSearchParams()
  const tokens = params.getAll('token')
  const token = tokens.length === 1 ? tokens[0] : ''
  return <SignupContent key={token} token={token} />
}

function SignupContent({ token }: { token: string }) {
  const navigate = useNavigate()
  const { data, error } = useInvitation(token)

  if (error) {
    const isExpired = /만료|expired/i.test(error)
    return <AuthLayout headingId="signup-heading">
      <div className="flex w-[416px] max-w-full flex-col gap-ds-48">
        <header className="flex flex-col gap-ds-8">
          <h1 id="signup-heading" className="text-h1 text-text-neutral-default">회원가입</h1>
          <p role="alert" className="break-words text-body1-regular text-text-neutral-muted">{isExpired ? '만료된 초대링크입니다' : error}</p>
        </header>
        <ActionButton size="lg" className="w-full" onClick={() => navigate('/', { replace: true })}>로그인 화면으로 이동</ActionButton>
      </div>
    </AuthLayout>
  }

  return <AuthLayout headingId="signup-heading"><div className="flex w-[416px] max-w-full flex-col gap-ds-48">
    <header className="flex flex-col gap-ds-8">
      <h1 id="signup-heading" className="text-h1 text-text-neutral-default">회원가입</h1>
      <p className="break-words text-body1-regular text-text-neutral-muted">{data ? `${data.academyName}에서 보내주신 초대예요.` : 'AUTEDI에 오신 것을 환영합니다'}</p>
    </header>
    {data ? <SignupForm token={token} invitation={data} /> : <p role="status" className="text-body2-regular text-text-neutral-subtle">초대 정보를 확인하고 있어요.</p>}
    <div className="flex flex-col gap-ds-12 text-center text-caption text-text-neutral-subtle">
      <p>이미 계정이 있으신가요? <Link to="/" className="underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-brand-focus">로그인</Link></p>
      <p>가입에 문제가 있으신가요? <a href={`mailto:${LOGIN_SUPPORT.email}`} className="underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2">운영팀에 문의해주세요.</a></p>
    </div>
  </div></AuthLayout>
}
