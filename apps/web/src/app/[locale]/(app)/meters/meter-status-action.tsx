'use client'

import { useActionState } from 'react'
import { useTranslations } from 'next-intl'
import type { MeterRow } from '@/lib/types'
import { changeMeterStatusAction } from './actions'

export function MeterStatusAction({ locale, meter }: { locale: string; meter: MeterRow }) {
  const t = useTranslations('inventory')
  const action = changeMeterStatusAction.bind(null, locale, meter.id)
  const [state, formAction, pending] = useActionState(
    action,
    {} as { ok?: boolean; error?: string },
  )

  return (
    <form action={formAction} className="flex items-center gap-2">
      <input type="hidden" name="version" value={meter.version} />
      <input type="hidden" name="reason" value={t('statusReason')} />
      <select name="status" defaultValue={meter.status} className="input min-w-28 py-1.5 text-xs">
        <option value="active">{t('status_active')}</option>
        <option value="stopped">{t('status_stopped')}</option>
        <option value="cancelled">{t('status_cancelled')}</option>
      </select>
      <button type="submit" disabled={pending} className="btn-ghost px-2 py-1.5 text-xs">
        {pending ? '…' : t('updateStatus')}
      </button>
      {state?.error && <span className="text-xs text-rose-600">{t('statusError')}</span>}
    </form>
  )
}
