import { redirect } from 'next/navigation'
import { getTranslations } from 'next-intl/server'

import { HeaderBar } from '@/components/header-bar'
import { Sidebar } from '@/components/sidebar'
import { getCurrentUser } from '@/lib/current-user'

// Toutes les pages authentifiées dépendent de la session et des données live :
// elles ne doivent jamais être prérendues statiquement.
export const dynamic = 'force-dynamic'

export default async function AppLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  const user = await getCurrentUser()
  const t = await getTranslations('common')

  if (!user) {
    redirect(`/${locale}/login`)
  }

  if (user.mustChangePassword) {
    redirect(`/${locale}/change-password`)
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-brand-700 focus:shadow-card focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-300"
      >
        {t('skipToContent')}
      </a>
      <Sidebar permissions={user.permissions} />
      <div className="lg:ms-64">
        <HeaderBar
          locale={locale}
          firstName={user.firstName}
          lastName={user.lastName}
          email={user.email}
          roles={user.roles}
        />
        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8"
        >
          {children}
        </main>
      </div>
    </div>
  )
}
