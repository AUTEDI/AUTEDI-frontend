import { Link, Outlet } from 'react-router'
import { useAuthStore } from '../../stores/useAuthStore'

export default function TeacherAccess() {
  const user = useAuthStore(state => state.user)
  if (user?.role !== 'DIRECTOR') return <div className="flex flex-col items-start gap-ds-16 p-ds-48"><h1 className="text-h2 text-text-neutral-default">선생님 관리는 원장만 이용할 수 있어요.</h1><Link to="/main" className="text-label1-medium text-text-brand-strong">홈으로 돌아가기</Link></div>
  return <Outlet key={`${user.academyId}:${user.userId}`} />
}
