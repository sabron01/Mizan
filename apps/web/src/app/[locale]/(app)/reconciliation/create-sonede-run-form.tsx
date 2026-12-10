'use client'

import { useActionState } from 'react'
import { useTranslations } from 'next-intl'
import { createSonedeRunAction } from './reconciliation-actions'

interface ReadingOption {
  id: string
  readingDate: string
  currentIndex: string | null
  source: string
}

export function CreateSonedeRunForm({
  locale,
  meterId,
  readings,
}: {
  locale: string
  meterId: string
  readings: ReadingOption[]
}) {
  const t = useTranslations('reconciliation')
  const action = createSonedeRunAction.bind(null, locale)
  const [state, formAction, pending] = useActionState(action, {} as { ok?: boolean; error?: string })

  return (
    <form action={formAction} className="card grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
      <input type="hidden" name="meterId" value={meterId} />
      <label className="label">
        {t('startReading')}
        <select name="startReadingId" required className="input mt-1">
          <option value="">{t('selectReading')}</option>
          {readings.map((reading) => (
            <option key={reading.id} value={reading.id}>
              {new Date(reading.readingDate).toLocaleDateString(locale)} · {reading.currentIndex}
            </option>
          ))}
        </select>
      </label>
      <label className="label">
        {t('endReading')}
        <select name="endReadingId" required className="input mt-1">
          <option value="">{t('selectReading')}</option>
          {readings.map((reading) => (
            <option key={reading.id} value={reading.id}>
              {new Date(reading.readingDate).toLocaleDateString(locale)} · {reading.currentIndex}
            </option>
          ))}
        </select>
      </label>
      <div className="flex items-end">
        <button type="submit" disabled={pending || readings.length < 2} className="btn-primary w-full">
          {pending ? '…' : t('calculateRun')}
        </button>
      </div>
      {state?.error && <p className="text-sm text-rose-600 sm:col-span-2 lg:col-span-4">{t('createRunError')}</p>}
      {state?.ok && <p className="text-sm text-emerald-700 sm:col-span-2 lg:col-span-4">{t('createRunSuccess')}</p>}
    </form>
  )
}
