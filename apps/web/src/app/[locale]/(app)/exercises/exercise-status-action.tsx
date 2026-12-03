'use client'

import { useActionState } from 'react'
import { useTranslations } from 'next-intl'
import { closeExerciseAction, reopenExerciseAction } from './exercises-actions'

interface Props {
  locale: string
  id: string
  status: 'open' | 'closed'
}

export function ExerciseStatusAction({ locale, id, status }: Props) {
  const t = useTranslations('exercises')
  const isOpen = status === 'open'
  const bound = isOpen ? closeExerciseAction.bind(null, locale, id) : reopenExerciseAction.bind(null, locale, id)
  const [state, formAction, pending] = useActionState(bound, {} as { ok?: boolean; error?: string })

  return (
    <form action={formAction}>
      <button
        type="submit"
        disabled={pending}
        className={isOpen ? 'btn-ghost px-3 py-1.5 text-xs' : 'btn-primary px-3 py-1.5 text-xs'}
      >
        {pending ? '…' : isOpen ? t('close') : t('reopen')}
      </button>
      {state?.error && <span className="text-xs text-rose-600">{state.error}</span>}
    </form>
  )
}
