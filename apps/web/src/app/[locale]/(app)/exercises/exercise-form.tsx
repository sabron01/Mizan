'use client'

import { useActionState } from 'react'
import { useTranslations } from 'next-intl'
import { createExerciseAction } from './exercises-actions'

interface Props {
  locale: string
}

export function ExerciseForm({ locale }: Props) {
  const t = useTranslations('exercises')
  const action = createExerciseAction.bind(null, locale)
  const [state, formAction, pending] = useActionState(action, {} as { ok?: boolean; error?: string })

  return (
    <form action={formAction} className="card grid gap-3 p-4 sm:grid-cols-3">
      <label className="label">
        {t('year')}
        <input
          name="year"
          type="number"
          min={2000}
          max={2100}
          required
          defaultValue={new Date().getFullYear()}
          className="input mt-1"
        />
      </label>
      <label className="label sm:col-span-2">
        {t('label')}
        <input name="label" required maxLength={120} className="input mt-1" />
      </label>
      <div className="flex items-end gap-2 sm:col-span-3">
        <button type="submit" disabled={pending} className="btn-primary">
          {pending ? '…' : t('new')}
        </button>
        {state?.error && <span className="text-xs text-rose-600">{state.error}</span>}
      </div>
    </form>
  )
}
