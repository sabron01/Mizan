'use client'

import { useActionState } from 'react'
import { useTranslations } from 'next-intl'
import { createPeriodAction, updatePeriodAction } from './actions'

interface Props {
  locale: string
  exercises: Array<{ id: string; year: number; label: string }>
  period?: {
    id: string
    exerciseId: string
    code: string
    labelFr: string
    labelAr: string | null
    startDate: string
    endDate: string
  }
}

export function PeriodForm({ locale, exercises, period }: Props) {
  const t = useTranslations('billing-periods')
  const common = useTranslations('common')
  const action = period
    ? updatePeriodAction.bind(null, locale, period.id)
    : createPeriodAction.bind(null, locale)
  const [state, formAction, pending] = useActionState(action, {} as { error?: string })

  return (
    <form action={formAction} className="card grid gap-3 p-5 sm:grid-cols-2">
      {state?.error && (
        <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700 sm:col-span-2">
          {state.error === 'PERIOD_OVERLAP' ? t('overlap') : t('saveError')}
        </p>
      )}
      <label className="label">
        {t('exercise')}
        <select name="exerciseId" required className="input mt-1" defaultValue={period?.exerciseId ?? ''}>
          {!period && <option value="">{common('choose')}</option>}
          {exercises.map((exercise) => (
            <option key={exercise.id} value={exercise.id}>
              {exercise.year} — {exercise.label}
            </option>
          ))}
        </select>
      </label>
      <label className="label">
        {t('code')}
        <input name="code" required maxLength={20} className="input mt-1" defaultValue={period?.code ?? ''} />
      </label>
      <label className="label">
        {t('labelFr')}
        <input name="labelFr" required maxLength={160} className="input mt-1" defaultValue={period?.labelFr ?? ''} />
      </label>
      <label className="label">
        {t('labelAr')}
        <input name="labelAr" required maxLength={160} dir="rtl" className="input mt-1" defaultValue={period?.labelAr ?? ''} />
      </label>
      <label className="label">
        {t('startDate')}
        <input name="startDate" type="date" required className="input mt-1" defaultValue={period?.startDate.slice(0, 10) ?? ''} />
      </label>
      <label className="label">
        {t('endDate')}
        <input name="endDate" type="date" required className="input mt-1" defaultValue={period?.endDate.slice(0, 10) ?? ''} />
      </label>
      <div className="flex items-end gap-2 sm:col-span-2">
        <button type="submit" disabled={pending} className="btn-primary">
          {pending ? t('saving') : period ? t('saveChanges') : common('save')}
        </button>
      </div>
    </form>
  )
}
