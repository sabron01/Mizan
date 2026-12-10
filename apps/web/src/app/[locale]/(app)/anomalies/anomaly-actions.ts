'use server'

import { revalidatePath } from 'next/cache'
import { apiFetch } from '@/lib/api'

export async function createAnomalyAction(locale: string, formData: FormData): Promise<void> {
  const body = {
    meterId: String(formData.get('meterId') ?? ''),
    invoiceId: String(formData.get('invoiceId') ?? '') || null,
    type: String(formData.get('type') ?? '').trim(),
    description: String(formData.get('description') ?? '').trim(),
  }
  await apiFetch('/anomalies', { method: 'POST', body: JSON.stringify(body) })
  revalidatePath(`/${locale}/anomalies`)
}

export async function transitionAnomalyAction(locale: string, anomalyId: string, formData: FormData): Promise<void> {
  const body = {
    status: String(formData.get('status') ?? ''),
    comment: String(formData.get('comment') ?? '').trim(),
  }
  const endpoint = body.status === 'closed' ? 'validate' : body.status === 'rejected' ? 'reject' : 'transitions'
  await apiFetch(`/anomalies/${anomalyId}/${endpoint}`, { method: 'POST', body: JSON.stringify(body) })
  revalidatePath(`/${locale}/anomalies`)
  revalidatePath(`/${locale}/anomalies/${anomalyId}`)
}
