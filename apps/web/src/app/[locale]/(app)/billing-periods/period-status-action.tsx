'use client'

import { useActionState } from 'react'
import { useTranslations } from 'next-intl'
import { changePeriodStatusAction } from './actions'

interface Props {
  locale: string
  id: string
  status: 'open' | 'closed'
}

export function PeriodStatusAction({ locale, id, status }: Props) {
  const t = useTranslations('billing-periods')
  const next = status === 'open' ? 'closed' : 'open'
  const action = changePeriodStatusAction.bind(null, locale, id, next)
  const [state, formAction, pending] = useActionState(action, {} as { ok?: boolean; error?: string })

  return (
    <form action={formAction} className="flex items-center gap-2">
      <button
        type="submit"
        disabled={pending}
        className={status === 'open' ? 'btn-ghost px-3 py-1.5 text-xs' : 'btn-primary px-3 py-1.5 text-xs'}
      >
        {pending ? '…' : status === 'open' ? t('close') : t('reopen')}
      </button>
      {state?.error && <span className="text-xs text-rose-600">{t('saveError')}</span>}
    </form>
  )
}
