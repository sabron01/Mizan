'use client'

import { useActionState } from 'react'
import { useTranslations } from 'next-intl'
import { Icon } from '@/components/icons'
import { loginAction } from './actions'

export function LoginForm({ locale }: { locale: string }) {
  const t = useTranslations('auth')
  const tCommon = useTranslations('common')
  const [state, formAction, pending] = useActionState(loginAction.bind(null, locale), {
    error: undefined as string | undefined,
  })

  return (
    <form action={formAction} className="space-y-5">
      {state?.error && (
        <div className="flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-700">
          <Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{t(state.error)}</span>
        </div>
      )}

      <div>
        <label htmlFor="email" className="label">
          {t('email')}
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          required
          defaultValue="admin@tataouine.tn"
          className="input"
          placeholder="agent@tataouine.tn"
        />
      </div>

      <div>
        <label htmlFor="password" className="label">
          {t('password')}
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className="input"
          placeholder="••••••••••••"
        />
      </div>

      <button type="submit" disabled={pending} className="btn-primary w-full">
        {pending ? t('signingIn') : t('signIn')}
      </button>

      <p className="text-center text-[11px] leading-relaxed text-slate-400">{t('demoHint')}</p>
      <p className="text-center text-[11px] text-slate-400">{tCommon('organization')}</p>
    </form>
  )
}
