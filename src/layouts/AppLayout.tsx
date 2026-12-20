import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router'
import { logout } from '../apis/auth'
import GNB from '../components/gnb/GNB'
import Sidebar from '../components/sidebar/Sidebar'
import { sidebarItems } from '../components/sidebar/sidebarItems'
import { prefetchHome, prefetchMenu, prefetchStudents, prefetchTeachers } from '../queries/prefetch'
import { useAuthStore } from '../stores/useAuthStore'

export default function AppLayout() {
  const mainRef = useRef<HTMLElement>(null)
  const loggingOutRef = useRef(false)
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const user = useAuthStore(state => state.user)
  const [isLoggingOut, setIsLoggingOut] = useState(false)
  const [logoutError, setLogoutError] = useState('')

  useLayoutEffect(() => {
    mainRef.current?.scrollTo({ top: 0, left: 0, behavior: 'instant' })
  }, [pathname])

  // 로그인 직후 첫 화면을 그린 뒤 한가할 때 주요 목록을 미리 받아, 처음 메뉴를 옮길 때도 로딩이 뜨지 않게 한다.
  const ownerKey = user ? `${user.academyId}:${user.userId}` : ''
  useEffect(() => {
    if (!ownerKey) return
    const warmUp = () => { prefetchHome(); prefetchStudents(); prefetchTeachers() }
    if ('requestIdleCallback' in window) {
      const id = window.requestIdleCallback(warmUp, { timeout: 3000 })
      return () => window.cancelIdleCallback(id)
    }
    const timer = setTimeout(warmUp, 1000)
    return () => clearTimeout(timer)
  }, [ownerKey])

  // 메뉴에 마우스를 올리거나 포커스하면 그 화면의 데이터를 미리 받는다.
  const menuItems = sidebarItems
    .filter(item => item.id !== 'teachers' || user?.role === 'DIRECTOR')
    .map(item => ({ ...item, onMouseEnter: prefetchMenu[item.id], onFocus: prefetchMenu[item.id] }))

  async function handleLogout() {
    if (loggingOutRef.current) return
    loggingOutRef.current = true
    setIsLoggingOut(true)
    setLogoutError('')

    try {
      const { refreshToken, accessToken, clearSession } = useAuthStore.getState()
      if (refreshToken) await logout(refreshToken, accessToken)
      clearSession()
      navigate('/', { replace: true })
    } catch (error) {
      setLogoutError(error instanceof Error ? error.message : '로그아웃하지 못했어요. 다시 시도해주세요.')
    } finally {
      loggingOutRef.current = false
      setIsLoggingOut(false)
    }
  }

  return (
    // relative: 화면 읽기용 숨김 글자(sr-only, absolute)가 이 틀 밖으로 나가 문서 전체를 길게 만들지 않게 가둔다.
    <div className="relative flex h-dvh overflow-hidden">
      <Sidebar items={menuItems} />
      <div className="flex min-w-0 flex-1 flex-col">
        <GNB user={user} onAccountSettings={() => navigate('/account')} onAcademySettings={() => navigate('/academy')} onLogout={handleLogout} isLoggingOut={isLoggingOut} logoutError={logoutError} />
        <main ref={mainRef} className="relative min-h-0 flex-1 overflow-y-auto overscroll-y-none">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
