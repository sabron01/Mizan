'use client'

import { useActionState } from 'react'
import { useTranslations } from 'next-intl'
import { generateReportAction } from './reports-actions'

interface Props {
  locale: string
}

export function ReportsGenerateButton({ locale }: Props) {
  const t = useTranslations('reports')
  const action = generateReportAction.bind(null, locale)
  const [state, formAction, pending] = useActionState(action, {} as { ok?: boolean; error?: string })

  return (
    <form action={formAction}>
      <button type="submit" disabled={pending} className="btn-primary">
        {pending ? '…' : t('generate')}
      </button>
      {state?.error && <span className="ml-2 text-xs text-rose-600">{state.error}</span>}
    </form>
  )
}
