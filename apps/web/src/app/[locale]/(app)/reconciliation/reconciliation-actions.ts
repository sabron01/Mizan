'use server'

import { revalidatePath } from 'next/cache'
import { ApiError, apiFetch } from '@/lib/api'

export async function validateFindingAction(
  locale: string,
  findingId: string,
  _previous: { ok?: boolean; error?: string },
  formData: FormData,
) {
  const body = { notes: String(formData.get('notes') ?? '').trim() || undefined }
  try {
    await apiFetch(`/reconciliation/${findingId}/validate`, {
      method: 'POST',
      body: JSON.stringify(body),
    })
    revalidatePath(`/${locale}/reconciliation`)
    return { ok: true as const }
  } catch (error) {
    return { error: error instanceof ApiError ? error.code : 'ERROR' }
  }
}

export async function claimFindingAction(
  locale: string,
  findingId: string,
  _previous: { ok?: boolean; error?: string },
  formData: FormData,
) {
  const body = { reason: String(formData.get('reason') ?? '').trim() }
  try {
    await apiFetch(`/reconciliation/${findingId}/claim`, {
      method: 'POST',
      body: JSON.stringify(body),
    })
    revalidatePath(`/${locale}/reconciliation`)
    return { ok: true as const }
  } catch (error) {
    return { error: error instanceof ApiError ? error.code : 'ERROR' }
  }
}

export async function regularizeFindingAction(
  locale: string,
  findingId: string,
  _previous: { ok?: boolean; error?: string },
  formData: FormData,
) {
  const body = {
    invoiceId: String(formData.get('invoiceId') ?? ''),
    reason: String(formData.get('reason') ?? '').trim(),
  }
  try {
    await apiFetch(`/reconciliation/${findingId}/regularize`, {
      method: 'POST',
      body: JSON.stringify(body),
    })
    revalidatePath(`/${locale}/reconciliation`)
    return { ok: true as const }
  } catch (error) {
    return { error: error instanceof ApiError ? error.code : 'ERROR' }
  }
}

export async function createSonedeRunAction(
  locale: string,
  _previous: { ok?: boolean; error?: string },
  formData: FormData,
) {
  const body = {
    meterId: String(formData.get('meterId') ?? ''),
    startReadingId: String(formData.get('startReadingId') ?? ''),
    endReadingId: String(formData.get('endReadingId') ?? ''),
  }
  try {
    await apiFetch('/reconciliation/runs', {
      method: 'POST',
      body: JSON.stringify(body),
    })
    revalidatePath(`/${locale}/reconciliation`)
    return { ok: true as const }
  } catch (error) {
    return { error: error instanceof ApiError ? error.code : 'ERROR' }
  }
}
