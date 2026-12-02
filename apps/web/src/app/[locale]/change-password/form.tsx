'use client'

import { useActionState } from 'react'
import { useTranslations } from 'next-intl'

import { Icon } from '@/components/icons'
import { changePasswordAction, type ChangePasswordState } from './actions'

export function ChangePasswordForm({ locale }: { locale: string }) {
  const t = useTranslations('account')
  const [state, formAction, pending] = useActionState(
    changePasswordAction.bind(null, locale),
    {} as ChangePasswordState,
  )

  return (
    <form action={formAction} className="space-y-5">
      {state?.error && (
        <div className="flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-700">
          <Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{t(state.error)}</span>
        </div>
      )}

      <div>
        <label htmlFor="currentPassword" className="label">
          {t('current')}
        </label>
        <input
          id="currentPassword"
          name="currentPassword"
          type="password"
          autoComplete="current-password"
          required
          className="input"
        />
      </div>

      <div>
        <label htmlFor="newPassword" className="label">
          {t('new')}
        </label>
        <input
          id="newPassword"
          name="newPassword"
          type="password"
          autoComplete="new-password"
          required
          minLength={12}
          className="input"
        />
        <p className="mt-1 text-[11px] text-slate-500">{t('policy')}</p>
      </div>

      <div>
        <label htmlFor="confirmPassword" className="label">
          {t('confirm')}
        </label>
        <input
          id="confirmPassword"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          required
          minLength={12}
          className="input"
        />
      </div>

      <button type="submit" disabled={pending} className="btn-primary w-full">
        {pending ? t('submitting') : t('submit')}
      </button>
    </form>
  )
}
