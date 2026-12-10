'use server'

import { revalidatePath } from 'next/cache'
import { ApiError, apiFetch } from '@/lib/api'

export async function updateSettingsAction(
  locale: string,
  _previous: { ok?: boolean; error?: string },
  formData: FormData,
) {
  const text = (key: string) => String(formData.get(key) ?? '').trim()
  const num = (key: string) => Number(formData.get(key) ?? 0)

  const values: Record<string, unknown> = {
    'org.name_fr': text('org.name_fr'),
    'org.name_ar': text('org.name_ar'),
    'org.default_locale': text('org.default_locale') || 'fr',
    'org.currency': text('org.currency') || 'TND',
    'invoice.number_prefix': text('invoice.number_prefix'),
    'correspondence.number_prefix': text('correspondence.number_prefix'),
    'document.number_prefix': text('document.number_prefix'),
    'reconciliation.threshold_amount': num('reconciliation.threshold_amount'),
    'reconciliation.default_unit_price': num('reconciliation.default_unit_price'),
    'sonede.billing_alert_delay_days': num('sonede.billing_alert_delay_days'),
    'security.max_failed_logins': num('security.max_failed_logins'),
    'security.lock_minutes': num('security.lock_minutes'),
  }

  try {
    await apiFetch('/settings', { method: 'PUT', body: JSON.stringify(values) })
    revalidatePath(`/${locale}/settings`)
    return { ok: true as const }
  } catch (error) {
    return { error: error instanceof ApiError ? error.code : 'ERROR' }
  }
}
