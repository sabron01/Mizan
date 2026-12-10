'use client'

import { useActionState, useState } from 'react'
import { useTranslations } from 'next-intl'
import type { MeterRow } from '@/lib/types'
import { createReadingAction } from './actions'

interface PeriodOption {
  id: string
  code: string
  labelFr: string
  labelAr: string | null
}

export function ReadingForm({
  locale,
  meters,
  periods,
}: {
  locale: string
  meters: MeterRow[]
  periods: PeriodOption[]
}) {
  const t = useTranslations('readings')
  const common = useTranslations('common')
  const [source, setSource] = useState('field')
  const action = createReadingAction.bind(null, locale)
  const [state, formAction, pending] = useActionState(action, {} as { error?: string })
  const errorKey: Record<string, string> = {
    INCONSISTENT_INDEX: 'inconsistentIndex',
    REAL_INDEX_REQUIRED: 'realIndexRequired',
    ESTIMATED_QUANTITY_REQUIRED: 'estimatedQuantityRequired',
    INDEX_REGRESSION: 'indexRegression',
    DUPLICATE_READING: 'duplicateReading',
    PERIOD_CLOSED: 'periodClosed',
    READING_OUTSIDE_PERIOD: 'outsidePeriod',
  }

  return (
    <form action={formAction} className="card grid gap-4 p-5 sm:grid-cols-2">
      {state?.error && (
        <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700 sm:col-span-2">
          {errorKey[state.error] ? t(errorKey[state.error]) : t('createError')}
        </p>
      )}
      <label className="label">
        {t('meter')}
        <select name="meterId" required className="input mt-1" defaultValue="">
          <option value="">{common('choose')}</option>
          {meters.map((meter) => (
            <option key={meter.id} value={meter.id}>
              {meter.code} — {locale === 'ar' ? meter.place.nameAr ?? meter.place.nameFr : meter.place.nameFr}
            </option>
          ))}
        </select>
      </label>
      <label className="label">
        {t('period')}
        <select name="periodId" className="input mt-1" defaultValue="">
          <option value="">{t('withoutPeriod')}</option>
          {periods.map((period) => (
            <option key={period.id} value={period.id}>
              {period.code} — {locale === 'ar' ? period.labelAr ?? period.labelFr : period.labelFr}
            </option>
          ))}
        </select>
      </label>
      <label className="label">
        {t('readingDate')}
        <input name="readingDate" type="date" required max={new Date().toISOString().slice(0, 10)} className="input mt-1" />
      </label>
      <label className="label">
        {t('source')}
        <select name="source" required className="input mt-1" value={source} onChange={(event) => setSource(event.target.value)}>
          <option value="field">{t('source_field')}</option>
          <option value="estimated">{t('source_estimated')}</option>
          <option value="import">{t('source_import')}</option>
        </select>
      </label>
      {source === 'estimated' ? (
        <label className="label sm:col-span-2">
          {t('quantity')}
          <input name="quantity" type="number" min="0" step="0.001" required className="input mt-1" />
          <p className="mt-1 text-xs text-slate-500">{t('estimatedQuantityHint')}</p>
        </label>
      ) : (
        <>
          <label className="label">
            {t('previousIndex')}
            <input name="previousIndex" type="number" min="0" step="0.001" required className="input mt-1" />
          </label>
          <label className="label">
            {t('currentIndex')}
            <input name="currentIndex" type="number" min="0" step="0.001" required className="input mt-1" />
          </label>
        </>
      )}
      <label className="label sm:col-span-2">
        {t('notes')}
        <textarea name="notes" rows={3} maxLength={2000} className="input mt-1" />
      </label>
      <div className="sm:col-span-2">
        <button type="submit" disabled={pending || meters.length === 0} className="btn-primary">
          {pending ? t('saving') : t('saveReading')}
        </button>
        {meters.length === 0 && <p className="mt-2 text-sm text-slate-500">{t('noActiveMeters')}</p>}
      </div>
    </form>
  )
}
