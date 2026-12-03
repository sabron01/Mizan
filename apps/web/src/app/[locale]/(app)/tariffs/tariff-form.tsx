'use client'

import { useActionState, useEffect, useRef, useState } from 'react'
import { useTranslations } from 'next-intl'
import { Icon } from '@/components/icons'
import type { CategoryRow } from '@/lib/types'
import { createTariffAction } from './actions'
import { TariffFields } from './tariff-fields'

interface Props {
  locale: string
  categories: CategoryRow[]
  exercises: Array<{ id: string; year: number; label: string }>
}

export function TariffForm({ locale, categories, exercises }: Props) {
  const t = useTranslations('tariffs')
  const common = useTranslations('common')
  const [open, setOpen] = useState(false)
  const formRef = useRef<HTMLFormElement>(null)
  const action = createTariffAction.bind(null, locale)
  const [state, formAction, pending] = useActionState(action, {} as { ok?: boolean; error?: string })

  useEffect(() => {
    if (state?.ok) formRef.current?.reset()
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
          className="text-xs font-medium text-slate-500"
        >
          {common('cancel')}
        </button>
      </div>
      {state?.ok && (
        <p className="mb-3 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          {t('created')}
        </p>
      )}
      {state?.error && (
        <p className="mb-3 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
          {state.error === 'TARIFF_EXISTS' ? t('duplicate') : t('saveError')}
        </p>
      )}
      <form ref={formRef} action={formAction} className="grid gap-3 sm:grid-cols-3">
        <TariffFields locale={locale} categories={categories} exercises={exercises} />
        <div className="flex items-end gap-2 sm:col-span-3">
          <button disabled={pending} className="btn-primary" type="submit">
            {pending ? t('saving') : common('save')}
          </button>
          <button type="button" onClick={() => setOpen(false)} className="btn-ghost">
            {common('cancel')}
          </button>
        </div>
      </form>
    </div>
  )
}
