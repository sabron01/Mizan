import { redirect } from 'next/navigation'
import { getTranslations } from 'next-intl/server'

import { Brand } from '@/components/brand'
import { Icon } from '@/components/icons'
import { getCurrentUser } from '@/lib/current-user'
import { ChangePasswordForm } from './form'

export default async function ChangePasswordPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  const user = await getCurrentUser()

  if (!user) {
    redirect(`/${locale}/login`)
  }

  if (!user.mustChangePassword) {
    redirect(`/${locale}/dashboard`)
  }

  const t = await getTranslations('account')

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-5 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8">
          <Brand />
        </div>

        <div className="card p-6 sm:p-8">
          <span className="mb-4 grid h-11 w-11 place-items-center rounded-xl bg-amber-50 text-amber-600">
            <Icon name="shield" className="h-5 w-5" />
          </span>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">{t('title')}</h1>
          <p className="mt-1.5 text-sm text-slate-500">{t('subtitle')}</p>
          <p className="mt-1 text-xs text-slate-400">
            {user.firstName} {user.lastName} — {user.email}
          </p>

          <div className="mt-7">
            <ChangePasswordForm locale={locale} />
          </div>
        </div>
      </div>
    </div>
  )
}
