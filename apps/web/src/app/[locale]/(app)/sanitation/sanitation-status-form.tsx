'use client'

import { useActionState } from 'react'
import { useTranslations } from 'next-intl'
import { createSanitationMeterStatusAction } from './sanitation-actions'

export function SanitationStatusForm({ locale, meterId }: { locale: string; meterId: string }) {
  const t = useTranslations('sanitation')
  const action = createSanitationMeterStatusAction.bind(null, locale, meterId)
  const [state, formAction, pending] = useActionState(action, {} as { ok?: boolean; error?: string })

  return (
    <form action={formAction} className="card space-y-4 p-5">
      <h3 className="font-semibold text-slate-900">{t('setMeterStatus')}</h3>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-slate-600">{t('meterStatus')}</span>
          <select name="status" required defaultValue="to_verify" className="input w-full py-1.5 text-sm">
            <option value="applicable">{t('meterStatus_applicable')}</option>
            <option value="exempt">{t('meterStatus_exempt')}</option>
            <option value="to_verify">{t('meterStatus_to_verify')}</option>
          </select>
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-slate-600">{t('effectiveFrom')}</span>
          <input name="effectiveFrom" type="date" required defaultValue={new Date().toISOString().slice(0, 10)} className="input w-full py-1.5 text-sm" />
        </label>
      </div>
      <label className="block">
        <span className="mb-1 block text-xs font-medium text-slate-600">{t('reason')}</span>
        <input name="reason" maxLength={500} className="input w-full py-1.5 text-sm" />
      </label>
      <button type="submit" disabled={pending} className="btn-primary">
        {pending ? '…' : t('saveStatus')}
      </button>
      {state?.ok && <p className="text-xs text-emerald-700">{t('statusSaved')}</p>}
      {state?.error && <p className="text-xs text-rose-600">{state.error}</p>}
    </form>
  )
}
