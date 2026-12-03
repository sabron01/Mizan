'use client'

import { useActionState } from 'react'
import { useTranslations } from 'next-intl'
import { createSanitationAlertAction } from './sanitation-actions'
import type { InvoiceRow, MeterRow } from '@/lib/types'

interface Props {
  locale: string
  invoices: InvoiceRow[]
  meters: MeterRow[]
}

export function SanitationAlertForm({ locale, invoices, meters }: Props) {
  const t = useTranslations('sanitation')
  const action = createSanitationAlertAction.bind(null, locale)
  const [state, formAction, pending] = useActionState(action, {} as { ok?: boolean; error?: string })

  return (
    <form action={formAction} className="card space-y-4 p-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-slate-600">{t('invoice')}</span>
          <select name="invoiceId" required className="input w-full py-1.5 text-sm">
            {invoices.map((inv) => (
              <option key={inv.id} value={inv.id}>
                {inv.number}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-slate-600">{t('meter')}</span>
          <select name="meterId" required className="input w-full py-1.5 text-sm">
            {meters.map((m) => (
              <option key={m.id} value={m.id}>
                {m.code}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-slate-600">{t('reason')}</span>
          <input name="reasonFr" required maxLength={500} className="input w-full py-1.5 text-sm" />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-slate-600">{t('amount')}</span>
          <input
            name="amount"
            type="number"
            step="0.001"
            min="0"
            required
            className="input w-full py-1.5 text-sm"
          />
        </label>
      </div>
      <label className="block">
        <span className="mb-1 block text-xs font-medium text-slate-600">{t('reason')}</span>
        <input name="reasonAr" maxLength={500} className="input w-full py-1.5 text-sm" />
      </label>
      <label className="block">
        <span className="mb-1 block text-xs font-medium text-slate-600">{t('assignee')}</span>
        <input name="assigneeId" className="input w-full py-1.5 text-sm" placeholder="UUID" />
      </label>
      <label className="block">
        <span className="mb-1 block text-xs font-medium text-slate-600">{t('notes') ?? t('reason')}</span>
        <textarea name="notes" rows={3} className="input w-full py-1.5 text-sm" />
      </label>
      <button type="submit" disabled={pending} className="btn-primary">
        {pending ? '…' : t('newAlert')}
      </button>
      {state?.error && <span className="text-xs text-rose-600">{state.error}</span>}
    </form>
  )
}
