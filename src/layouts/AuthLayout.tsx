import type { ReactNode } from 'react'
import LoginBrandSection from '../pages/login/components/LoginBrandSection'

export default function AuthLayout({ headingId, children }: { headingId: string; children: ReactNode }) {
  return <main className="flex min-h-dvh w-full flex-row bg-white">
    <LoginBrandSection className="w-[calc(100%*7/18)] shrink-0" />
    <section aria-labelledby={headingId} className="flex min-h-dvh min-w-0 flex-1 items-center justify-center px-ds-24 py-ds-48 lg:px-ds-48">
      {children}
    </section>
  </main>
}
