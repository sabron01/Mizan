'use client'

import { useActionState } from 'react'
import { useTranslations } from 'next-intl'
import { createCorrespondenceAction } from './correspondences-actions'

interface Props {
  locale: string
  templates: Array<{ id: string; code: string }>
}

export function CorrespondenceForm({ locale, templates }: Props) {
  const t = useTranslations('correspondence')
  const action = createCorrespondenceAction.bind(null, locale)
  const [state, formAction, pending] = useActionState(action, {} as { ok?: boolean; error?: string })

  return (
    <form action={formAction} className="card space-y-4 p-6">
      <label className="block">
        <span className="mb-1 block text-xs font-medium text-slate-600">{t('template')}</span>
        <select name="templateId" className="input w-full py-1.5 text-sm">
          <option value="">—</option>
          {templates.map((tpl) => (
            <option key={tpl.id} value={tpl.id}>
              {tpl.code}
            </option>
          ))}
        </select>
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-slate-600">{t('recipient')}</span>
          <input name="recipientOrg" required className="input w-full py-1.5 text-sm" />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-slate-600">{t('recipient')}</span>
          <input name="recipientName" className="input w-full py-1.5 text-sm" />
        </label>
      </div>
      <label className="block">
        <span className="mb-1 block text-xs font-medium text-slate-600">{t('subject')}</span>
        <input name="subjectFr" required maxLength={300} className="input w-full py-1.5 text-sm" />
      </label>
      <label className="block">
        <span className="mb-1 block text-xs font-medium text-slate-600">{t('subject')}</span>
        <input name="subjectAr" maxLength={300} className="input w-full py-1.5 text-sm" />
      </label>
      <label className="block">
        <span className="mb-1 block text-xs font-medium text-slate-600">{t('body')}</span>
        <textarea name="bodyFr" required rows={5} maxLength={5000} className="input w-full py-1.5 text-sm" />
      </label>
      <label className="block">
        <span className="mb-1 block text-xs font-medium text-slate-600">{t('body')}</span>
        <textarea name="bodyAr" rows={5} maxLength={5000} className="input w-full py-1.5 text-sm" />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-slate-600">{t('date')}</span>
          <input name="date" type="date" required className="input w-full py-1.5 text-sm" />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-slate-600">{t('responseDue')}</span>
          <input name="responseDueDate" type="date" className="input w-full py-1.5 text-sm" />
        </label>
      </div>
      <button type="submit" disabled={pending} className="btn-primary">
        {pending ? '…' : t('new')}
      </button>
      {state?.error && <span className="text-xs text-rose-600">{state.error}</span>}
    </form>
  )
}
