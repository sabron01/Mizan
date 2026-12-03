'use client'

import { useActionState } from 'react'
import { useTranslations } from 'next-intl'
import { claimFindingAction, regularizeFindingAction, validateFindingAction } from './reconciliation-actions'

interface Props {
  locale: string
  findingId: string
  status: string
  invoiceId?: string | null
  invoices?: Array<{ id: string; number: string }>
}

export function ReconciliationFindingAction({
  locale,
  findingId,
  status,
  invoiceId,
  invoices,
}: Props) {
  const t = useTranslations('reconciliation')
  const validateAction = validateFindingAction.bind(null, locale, findingId)
  const claimAction = claimFindingAction.bind(null, locale, findingId)
  const regularizeAction = regularizeFindingAction.bind(null, locale, findingId)
  const [validateState, validateFormAction, validatePending] = useActionState(validateAction, {} as { ok?: boolean; error?: string })
  const [claimState, claimFormAction, claimPending] = useActionState(claimAction, {} as { ok?: boolean; error?: string })
  const [regularizeState, regularizeFormAction, regularizePending] = useActionState(regularizeAction, {} as { ok?: boolean; error?: string })

  const actionable = status === 'pending' || status === 'validated'

  if (!actionable) {
    return <span className="text-xs text-slate-400">{t('status_closed')}</span>
  }

  return (
    <div className="flex flex-wrap gap-2">
      <form action={validateFormAction} className="flex items-center gap-2">
        <input type="hidden" name="notes" defaultValue={t('validateReason')} />
        <button type="submit" disabled={validatePending} className="btn-primary px-3 py-1.5 text-xs">
          {validatePending ? '…' : t('validate')}
        </button>
        {validateState?.error && <span className="text-xs text-rose-600">{t('validateError')}</span>}
      </form>
      <form action={claimFormAction} className="flex items-center gap-2">
        <textarea
          name="reason"
          required
          rows={2}
          className="input w-56 py-1.5 text-xs"
        />
        <button type="submit" disabled={claimPending} className="btn-ghost px-3 py-1.5 text-xs">
          {claimPending ? '…' : t('claim')}
        </button>
        {claimState?.error && <span className="text-xs text-rose-600">{t('claimError')}</span>}
      </form>
      <form action={regularizeFormAction} className="flex items-center gap-2">
        <select name="invoiceId" required className="input min-w-44 py-1.5 text-xs" defaultValue={invoiceId ?? undefined}>
          {(invoices ?? []).map((inv) => (
            <option key={inv.id} value={inv.id}>
              {inv.number}
            </option>
          ))}
        </select>
        <textarea
          name="reason"
          required
          rows={2}
          className="input w-56 py-1.5 text-xs"
        />
        <button type="submit" disabled={regularizePending} className="btn-ghost px-3 py-1.5 text-xs">
          {regularizePending ? '…' : t('regularize')}
        </button>
        {regularizeState?.error && <span className="text-xs text-rose-600">{t('regularizeError')}</span>}
      </form>
    </div>
  )
}
