'use client'

import { useActionState } from 'react'
import { useTranslations } from 'next-intl'
import { updateSanitationAlertAction } from './sanitation-actions'

interface Props {
  locale: string
  alertId: string
  status: string
}

export function SanitationAlertStatusAction({ locale, alertId, status }: Props) {
  const t = useTranslations('sanitation')
  const action = updateSanitationAlertAction.bind(null, locale, alertId)
  const [state, formAction, pending] = useActionState(action, {} as { ok?: boolean; error?: string })

  return (
    <form action={formAction} className="flex flex-wrap items-center gap-2">
      <select name="status" defaultValue={status} className="input min-w-40 py-1.5 text-xs">
        <option value="to_review">{t('status_to_review')}</option>
        <option value="disputed">{t('status_disputed')}</option>
        <option value="refunded">{t('status_refunded')}</option>
        <option value="rejected">{t('status_rejected')}</option>
      </select>
      {status === 'refunded' && (
        <input
          name="refundedAmount"
          type="number"
          step="0.001"
          min="0"
          className="input w-32 py-1.5 text-xs"
          placeholder="Remboursé"
        />
      )}
      <input
        name="notes"
        defaultValue=""
        className="input min-w-48 py-1.5 text-xs"
        placeholder={t('reason')}
      />
      <button type="submit" disabled={pending} className="btn-ghost px-3 py-1.5 text-xs">
        {pending ? '…' : t('updateStatus')}
      </button>
      {state?.error && <span className="text-xs text-rose-600">{state.error}</span>}
    </form>
  )
}
