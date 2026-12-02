'use client'

import { useActionState, useEffect, useRef, useState } from 'react'
import { useTranslations } from 'next-intl'

import { Icon } from '@/components/icons'
import { createUserAction, type CreateUserState } from './actions'

export function CreateUserForm({
  locale,
  roles,
}: {
  locale: string
  roles: { code: string; labelFr: string; labelAr: string }[]
}) {
  const t = useTranslations('users')
  const tCommon = useTranslations('common')
  const [open, setOpen] = useState(false)
  const formRef = useRef<HTMLFormElement>(null)
  const [state, formAction, pending] = useActionState(createUserAction.bind(null, locale), {
    ok: false,
  } as CreateUserState)

  useEffect(() => {
    if (state?.ok) {
      formRef.current?.reset()
    }
  }, [state])

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="btn-primary">
        <Icon name="plus" className="h-4 w-4" />
        {t('new')}
      </button>
    )
  }

  return (
    <div className="card w-full p-5">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-800">{t('new')}</h3>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="text-xs font-medium text-slate-500 hover:text-slate-800"
        >
          {tCommon('cancel')}
        </button>
      </div>

      {state?.ok && (
        <div className="mb-4 flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-sm text-emerald-700">
          <Icon name="check" className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{t('created')}</span>
        </div>
      )}

      {state?.error && (
        <div className="mb-4 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-700">
          <Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{t('error')}</span>
        </div>
      )}

      <form ref={formRef} action={formAction} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="firstName" className="label">
              {t('firstName')}
            </label>
            <input id="firstName" name="firstName" required className="input" />
          </div>
          <div>
            <label htmlFor="lastName" className="label">
              {t('lastName')}
            </label>
            <input id="lastName" name="lastName" required className="input" />
          </div>
        </div>

        <div>
          <label htmlFor="email" className="label">
            {t('email')}
          </label>
          <input id="email" name="email" type="email" required className="input" />
        </div>

        <div>
          <label htmlFor="password" className="label">
            {t('password')}
          </label>
          <input
            id="password"
            name="password"
            type="text"
            required
            minLength={12}
            className="input font-mono"
            placeholder="Mizan@2026!"
          />
          <p className="mt-1 text-[11px] text-slate-500">{t('passwordHint')}</p>
        </div>

        <fieldset>
          <legend className="label">{t('roles')}</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {roles.map((role) => (
              <label
                key={role.code}
                className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
              >
                <input
                  type="checkbox"
                  name="roles"
                  value={role.code}
                  className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                />
                <span>{locale === 'ar' ? role.labelAr : role.labelFr}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="flex items-center gap-3">
          <button type="submit" disabled={pending} className="btn-primary">
            {pending ? t('creating') : t('create')}
          </button>
          <button type="button" onClick={() => setOpen(false)} className="btn-ghost">
            {tCommon('cancel')}
          </button>
        </div>
      </form>
    </div>
  )
}
