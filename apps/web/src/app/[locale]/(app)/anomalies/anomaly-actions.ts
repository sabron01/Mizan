'use server'

import { revalidatePath } from 'next/cache'
import { ApiError, apiFetch } from '@/lib/api'

export async function createAnomalyAction(locale: string, _previous: { ok?: boolean; error?: string }, formData: FormData) {
  const body = {
    meterId: String(formData.get('meterId') ?? ''),
    invoiceId: String(formData.get('invoiceId') ?? '') || null,
    type: String(formData.get('type') ?? '').trim(),
    description: String(formData.get('description') ?? '').trim(),
  }
  try {
    await apiFetch('/anomalies', { method: 'POST', body: JSON.stringify(body) })
    revalidatePath(`/${locale}/anomalies`)
    return { ok: true as const }
  } catch (error) {
    return { error: error instanceof ApiError ? error.code : 'ERROR' }
  }
}

export async function transitionAnomalyAction(locale: string, anomalyId: string, _previous: { ok?: boolean; error?: string }, formData: FormData) {
  const body = {
    status: String(formData.get('status') ?? ''),
    comment: String(formData.get('comment') ?? '').trim(),
  }
  try {
    const endpoint = body.status === 'closed' ? 'validate' : body.status === 'rejected' ? 'reject' : 'transitions'
    await apiFetch(`/anomalies/${anomalyId}/${endpoint}`, { method: 'POST', body: JSON.stringify(body) })
    revalidatePath(`/${locale}/anomalies`)
    revalidatePath(`/${locale}/anomalies/${anomalyId}`)
    return { ok: true as const }
  } catch (error) {
    return { error: error instanceof ApiError ? error.code : 'ERROR' }
  }
}
