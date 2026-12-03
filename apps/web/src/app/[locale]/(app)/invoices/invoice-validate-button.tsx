'use client'

import { useActionState } from 'react'
import { useTranslations } from 'next-intl'
import { validateInvoiceAction } from './actions'

interface Props {
  locale: string
  id: string
  className?: string
}

export function InvoiceValidateButton({ locale, id, className }: Props) {
  const t = useTranslations('invoices')
  const action = validateInvoiceAction.bind(null, locale, id)
  const [state, formAction, pending] = useActionState(action, {} as { ok?: boolean; error?: string })

  return (
    <form
      action={formAction}
      onSubmit={(event) => {
        if (!window.confirm(t('confirmValidate'))) {
          event.preventDefault()
        }
      }}
    >
      <button
        type="submit"
        disabled={pending}
        className={className ?? 'btn-primary px-3 py-1.5 text-xs'}
      >
        {pending ? '…' : t('validate')}
      </button>
      {state?.error && <span className="ms-2 text-xs text-rose-600">{t('validateError')}</span>}
    </form>
  )
}
