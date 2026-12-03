'use client'

import { useTranslations } from 'next-intl'

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  const t = useTranslations('errors')

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-6 text-center">
      <p className="text-sm font-semibold uppercase tracking-widest text-rose-600">
        {t('errorLabel')}
      </p>
      <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{t('errorTitle')}</h1>
      <p className="max-w-md text-sm text-slate-500">{t('errorText')}</p>
      {error.digest && <p className="text-xs text-slate-400">{t('reference')} {error.digest}</p>}
      <button type="button" onClick={reset} className="btn-primary">
        {t('retry')}
      </button>
    </div>
  )
}
