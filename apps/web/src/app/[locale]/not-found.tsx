'use client'

import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'

export default function NotFound() {
  const t = useTranslations('errors')

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-6 text-center">
      <p className="text-sm font-semibold uppercase tracking-widest text-brand-600">404</p>
      <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{t('notFoundTitle')}</h1>
      <p className="max-w-md text-sm text-slate-500">{t('notFoundText')}</p>
      <Link href="/dashboard" className="btn-primary">
        {t('backHome')}
      </Link>
    </div>
  )
}
