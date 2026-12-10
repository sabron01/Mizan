'use server'

import { revalidatePath } from 'next/cache'
import { ApiError, apiFetch } from '@/lib/api'

export async function createSanitationAlertAction(
  locale: string,
  _previous: { ok?: boolean; error?: string },
  formData: FormData,
) {
  const body = {
    invoiceId: String(formData.get('invoiceId') ?? ''),
    meterId: String(formData.get('meterId') ?? ''),
    ruleId: String(formData.get('ruleId') ?? '') || null,
    reasonFr: String(formData.get('reasonFr') ?? '').trim(),
    reasonAr: String(formData.get('reasonAr') ?? '').trim() || null,
    amount: Number(formData.get('amount') ?? 0),
    assigneeId: String(formData.get('assigneeId') ?? '') || null,
    notes: String(formData.get('notes') ?? '').trim() || null,
  }
  try {
    await apiFetch('/sanitation', { method: 'POST', body: JSON.stringify(body) })
    revalidatePath(`/${locale}/sanitation`)
    return { ok: true as const }
  } catch (error) {
    return { error: error instanceof ApiError ? error.code : 'ERROR' }
  }
}

export async function updateSanitationAlertAction(
  locale: string,
  alertId: string,
  _previous: { ok?: boolean; error?: string },
  formData: FormData,
) {
  const body = {
    status: String(formData.get('status') ?? 'to_review'),
    assigneeId: String(formData.get('assigneeId') ?? '') || null,
    claimedAmount: formData.get('claimedAmount') ? Number(formData.get('claimedAmount')) : null,
    obtainedAmount: formData.get('obtainedAmount') ? Number(formData.get('obtainedAmount')) : null,
    refundedAmount: formData.get('refundedAmount') ? Number(formData.get('refundedAmount')) : null,
    notes: String(formData.get('notes') ?? '').trim() || null,
  }
  try {
    await apiFetch(`/sanitation/${alertId}`, { method: 'PATCH', body: JSON.stringify(body) })
    revalidatePath(`/${locale}/sanitation`)
    return { ok: true as const }
  } catch (error) {
    return { error: error instanceof ApiError ? error.code : 'ERROR' }
  }
}


export async function createSanitationMeterStatusAction(
  locale: string,
  meterId: string,
  _previous: { ok?: boolean; error?: string },
  formData: FormData,
) {
  const body = {
    status: String(formData.get('status') ?? 'to_verify'),
    effectiveFrom: String(formData.get('effectiveFrom') ?? ''),
    reason: String(formData.get('reason') ?? '').trim() || null,
  }
  try {
    await apiFetch(`/sanitation/meters/${meterId}/status-history`, {
      method: 'POST',
      body: JSON.stringify(body),
    })
    revalidatePath(`/${locale}/sanitation/meters/${meterId}`)
    revalidatePath(`/${locale}/sanitation`)
    return { ok: true as const }
  } catch (error) {
    return { error: error instanceof ApiError ? error.code : 'ERROR' }
  }
}
