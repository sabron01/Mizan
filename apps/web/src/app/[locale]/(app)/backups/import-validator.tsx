'use client'

import { useActionState } from 'react'
import { useTranslations } from 'next-intl'
import { validateBackupAction, type BackupValidation } from './actions'

export function ImportValidator({ locale }: { locale: string }) {
  const t = useTranslations('backups')
  const action = validateBackupAction.bind(null, locale)
  const [state, formAction, pending] = useActionState(action, {} as BackupValidation)

  return (
    <div className="card p-5">
      <h3 className="mb-1 text-sm font-semibold text-slate-800">{t('validateTitle')}</h3>
      <p className="mb-4 text-xs text-slate-500">{t('validateHint')}</p>
      <form action={formAction} className="flex flex-wrap items-center gap-3">
        <input
          type="file"
          name="file"
          accept="application/json,.json"
          required
          className="text-sm text-slate-600"
        />
        <button type="submit" disabled={pending} className="btn-primary">
          {pending ? t('validating') : t('validate')}
        </button>
      </form>

      {state?.error && (
        <p className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
          {state.error === 'FILE_REQUIRED'
            ? t('fileRequired')
            : state.error === 'INVALID_JSON'
              ? t('invalidJson')
              : t('validateError')}
        </p>
      )}

      {state?.ok && (
        <div className="mt-4 space-y-3">
          <p
            className={`rounded-lg px-3 py-2 text-sm ${
              state.valid
                ? 'bg-emerald-50 text-emerald-700'
                : 'bg-amber-50 text-amber-700'
            }`}
          >
            {state.valid ? t('validSnapshot') : t('invalidSnapshot')}
          </p>
          <p className="text-xs text-slate-500">
            {t('version')} {state.version} · {t('generatedAt')} {state.generatedAt}
          </p>
          {state.counts && Object.keys(state.counts).length > 0 && (
            <ul className="grid gap-1 text-xs text-slate-600 sm:grid-cols-2">
              {Object.entries(state.counts).map(([table, count]) => (
                <li key={table} className="flex justify-between rounded bg-slate-50 px-2 py-1">
                  <span>{table}</span>
                  <span className="font-medium">{count}</span>
                </li>
              ))}
            </ul>
          )}
          {state.errors && state.errors.length > 0 && (
            <ul className="space-y-1 text-xs text-rose-600">
              {state.errors.map((issue, index) => (
                <li key={`${issue.field}-${index}`}>
                  {issue.field}: {issue.message}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}
