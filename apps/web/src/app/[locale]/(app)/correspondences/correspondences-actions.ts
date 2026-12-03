'use server'

import { revalidatePath } from 'next/cache'
import { ApiError, apiFetch } from '@/lib/api'

export async function createCorrespondenceAction(
  locale: string,
  _previous: { ok?: boolean; error?: string },
  formData: FormData,
) {
  const body = {
    templateId: String(formData.get('templateId') ?? '') || null,
    recipientOrg: String(formData.get('recipientOrg') ?? '').trim(),
    recipientName: String(formData.get('recipientName') ?? '').trim() || null,
    subjectFr: String(formData.get('subjectFr') ?? '').trim(),
    subjectAr: String(formData.get('subjectAr') ?? '').trim() || null,
    bodyFr: String(formData.get('bodyFr') ?? '').trim(),
    bodyAr: String(formData.get('bodyAr') ?? '').trim() || null,
    date: String(formData.get('date') ?? ''),
    responseDueDate: String(formData.get('responseDueDate') ?? '') || null,
  }
  try {
    await apiFetch('/correspondences', { method: 'POST', body: JSON.stringify(body) })
    revalidatePath(`/${locale}/correspondences`)
    return { ok: true as const }
  } catch (error) {
    return { error: error instanceof ApiError ? error.code : 'ERROR' }
  }
}

export async function sendCorrespondenceAction(
  locale: string,
  id: string,
  _previous: { ok?: boolean; error?: string },
  formData: FormData,
) {
  const body = { notes: String(formData.get('notes') ?? '').trim() || undefined }
  try {
    await apiFetch(`/correspondences/${id}/send`, {
      method: 'POST',
      body: JSON.stringify(body),
    })
    revalidatePath(`/${locale}/correspondences`)
    return { ok: true as const }
  } catch (error) {
    return { error: error instanceof ApiError ? error.code : 'ERROR' }
  }
}
