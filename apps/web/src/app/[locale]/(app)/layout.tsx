import { redirect } from 'next/navigation'

import { HeaderBar } from '@/components/header-bar'
import { Sidebar } from '@/components/sidebar'
import { getCurrentUser } from '@/lib/current-user'

export default async function AppLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  const user = await getCurrentUser()

  if (!user) {
    redirect(`/${locale}/login`)
  }

  if (user.mustChangePassword) {
    redirect(`/${locale}/change-password`)
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <Sidebar permissions={user.permissions} />
      <div className="lg:ms-64">
        <HeaderBar
          locale={locale}
          firstName={user.firstName}
          lastName={user.lastName}
          email={user.email}
          roles={user.roles}
        />
        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
      </div>
    </div>
  )
}
