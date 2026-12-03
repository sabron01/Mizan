'use client'

import { useActionState } from 'react'
import { useTranslations } from 'next-intl'
import { sendCorrespondenceAction } from './correspondences-actions'

interface Props {
  locale: string
  id: string
}

export function CorrespondenceSendAction({ locale, id }: Props) {
  const t = useTranslations('correspondence')
  const action = sendCorrespondenceAction.bind(null, locale, id)
  const [state, formAction, pending] = useActionState(action, {} as { ok?: boolean; error?: string })

  return (
    <form action={formAction}>
      <button type="submit" disabled={pending} className="btn-primary px-3 py-1.5 text-xs">
        {pending ? '…' : t('send')}
      </button>
      {state?.error && <span className="text-xs text-rose-600">{state.error}</span>}
    </form>
  )
}
