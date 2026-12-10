'use client'

import { useActionState } from 'react'
import { useTranslations } from 'next-intl'
import { createMeterScheduleAction } from './actions'

export function ScheduleForm({ locale, meterId }: { locale: string; meterId: string }) {
  const t = useTranslations('meterSchedules')
  const action = createMeterScheduleAction.bind(null, locale, meterId)
  const [state, formAction, pending] = useActionState(action, {} as { ok?: boolean; error?: string })
  const monthNames = Array.from({ length: 12 }, (_, index) =>
    new Intl.DateTimeFormat(locale === 'ar' ? 'ar-TN' : 'fr-FR', { month: 'long', timeZone: 'UTC' })
      .format(new Date(Date.UTC(2026, index, 1))),
  )

  return (
    <form action={formAction} className="card grid gap-3 p-4 sm:grid-cols-4">
      <label className="label">
        {t('startMonth')}
        <select name="startMonth" className="input mt-1" defaultValue={String(new Date().getMonth() + 1)}>
          {monthNames.map((month, index) => <option key={month} value={index + 1}>{month}</option>)}
        </select>
      </label>
      <label className="label">
        {t('cycle')}
        <select name="cycleMonths" className="input mt-1" defaultValue="3">
          {[1, 2, 3, 4, 6, 12].map((value) => <option key={value} value={value}>{value} {t('months')}</option>)}
        </select>
      </label>
      <label className="label sm:col-span-2">
        {t('reason')}
        <input name="reason" maxLength={500} className="input mt-1" placeholder={t('reasonPlaceholder')} />
      </label>
      <p className="sm:col-span-4 text-xs text-slate-500">{t('changeNote')}</p>
      <div className="sm:col-span-4 flex flex-wrap items-center gap-3">
        <button className="btn-primary" disabled={pending} type="submit">
          {pending ? t('saving') : t('saveSchedule')}
        </button>
        {state.error && <p role="alert" className="text-sm text-red-700">{state.error === 'SCHEDULE_NOT_STARTED' ? t('pendingScheduleError') : t('saveError')}</p>}
        {state.ok && <p className="text-sm text-emerald-700">{t('saved')}</p>}
      </div>
    </form>
  )
}
