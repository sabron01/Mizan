'use client'

import { useActionState } from 'react'
import { useTranslations } from 'next-intl'
import { updateSettingsAction } from './settings-actions'

interface Props {
  locale: string
  settings: Record<string, unknown>
  editable: boolean
}

export function SettingsForm({ locale, settings, editable }: Props) {
  const t = useTranslations('settings')
  const action = updateSettingsAction.bind(null, locale)
  const [state, formAction, pending] = useActionState(action, {} as { ok?: boolean; error?: string })

  const value = (key: string, fallback = '') => {
    const raw = settings[key]
    return raw === undefined || raw === null ? fallback : String(raw)
  }

  return (
    <form action={formAction} className="space-y-5">
      <section className="card p-5">
        <h3 className="mb-4 text-sm font-semibold text-slate-800">{t('organization')}</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="label">
            {t('nameFr')}
            <input name="org.name_fr" defaultValue={value('org.name_fr')} disabled={!editable} className="input mt-1" />
          </label>
          <label className="label">
            {t('nameAr')}
            <input name="org.name_ar" defaultValue={value('org.name_ar')} disabled={!editable} className="input mt-1" />
          </label>
          <label className="label">
            {t('defaultLocale')}
            <select name="org.default_locale" defaultValue={value('org.default_locale', 'fr')} disabled={!editable} className="input mt-1">
              <option value="fr">Français</option>
              <option value="ar">العربية</option>
            </select>
          </label>
          <label className="label">
            {t('currency')}
            <input name="org.currency" defaultValue={value('org.currency', 'TND')} disabled={!editable} className="input mt-1" />
          </label>
        </div>
      </section>

      <section className="card p-5">
        <h3 className="mb-4 text-sm font-semibold text-slate-800">{t('prefixes')}</h3>
        <div className="grid gap-4 sm:grid-cols-3">
          <label className="label">
            {t('invoicePrefix')}
            <input name="invoice.number_prefix" defaultValue={value('invoice.number_prefix', 'FAC')} disabled={!editable} className="input mt-1" />
          </label>
          <label className="label">
            {t('correspondencePrefix')}
            <input name="correspondence.number_prefix" defaultValue={value('correspondence.number_prefix', 'CORR')} disabled={!editable} className="input mt-1" />
          </label>
          <label className="label">
            {t('documentPrefix')}
            <input name="document.number_prefix" defaultValue={value('document.number_prefix', 'DOC')} disabled={!editable} className="input mt-1" />
          </label>
        </div>
      </section>

      <section className="card p-5">
        <h3 className="mb-4 text-sm font-semibold text-slate-800">{t('reconciliation')}</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="label">
            {t('thresholdAmount')}
            <input
              name="reconciliation.threshold_amount"
              type="number"
              step="0.001"
              min="0"
              defaultValue={value('reconciliation.threshold_amount', '0.5')}
              disabled={!editable}
              className="input mt-1"
            />
          </label>
          <label className="label">
            {t('defaultUnitPrice')}
            <input
              name="reconciliation.default_unit_price"
              type="number"
              step="0.001"
              min="0"
              defaultValue={value('reconciliation.default_unit_price', '1.5')}
              disabled={!editable}
              className="input mt-1"
            />
          </label>
        </div>
      </section>

      <section className="card p-5">
        <h3 className="mb-4 text-sm font-semibold text-slate-800">{t('sonedeAlerts')}</h3>
        <label className="label max-w-sm">
          {t('billingAlertDelay')}
          <input name="sonede.billing_alert_delay_days" type="number" min="0" max="365" step="1" defaultValue={value('sonede.billing_alert_delay_days', '30')} disabled={!editable} className="input mt-1" />
        </label>
      </section>

      <section className="card p-5">
        <h3 className="mb-4 text-sm font-semibold text-slate-800">{t('security')}</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="label">
            {t('maxFailedLogins')}
            <input
              name="security.max_failed_logins"
              type="number"
              min="1"
              defaultValue={value('security.max_failed_logins', '5')}
              disabled={!editable}
              className="input mt-1"
            />
          </label>
          <label className="label">
            {t('lockMinutes')}
            <input
              name="security.lock_minutes"
              type="number"
              min="1"
              defaultValue={value('security.lock_minutes', '15')}
              disabled={!editable}
              className="input mt-1"
            />
          </label>
        </div>
      </section>

      {editable && (
        <div className="flex items-center gap-3">
          <button type="submit" disabled={pending} className="btn-primary">
            {pending ? '…' : t('save')}
          </button>
          {state?.ok && <span className="text-xs text-emerald-600">{t('saved')}</span>}
          {state?.error && <span className="text-xs text-rose-600">{state.error}</span>}
        </div>
      )}
    </form>
  )
}
