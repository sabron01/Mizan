'use server'

import { revalidatePath } from 'next/cache'
import { ApiError, apiFetch } from '@/lib/api'

export async function createExerciseAction(
  locale: string,
  _previous: { ok?: boolean; error?: string },
  formData: FormData,
) {
  const body = {
    year: Number(formData.get('year') ?? 0),
    label: String(formData.get('label') ?? '').trim(),
  }
  try {
    await apiFetch('/exercises', { method: 'POST', body: JSON.stringify(body) })
    revalidatePath(`/${locale}/exercises`)
    return { ok: true as const }
  } catch (error) {
    return { error: error instanceof ApiError ? error.code : 'ERROR' }
  }
}

export async function closeExerciseAction(
  locale: string,
  id: string,
  _previous: { ok?: boolean; error?: string },
) {
  try {
    await apiFetch(`/exercises/${id}/close`, { method: 'POST', body: JSON.stringify({}) })
    revalidatePath(`/${locale}/exercises`)
    return { ok: true as const }
  } catch (error) {
    return { error: error instanceof ApiError ? error.code : 'ERROR' }
  }
}

export async function reopenExerciseAction(
  locale: string,
  id: string,
  _previous: { ok?: boolean; error?: string },
) {
  try {
    await apiFetch(`/exercises/${id}/reopen`, { method: 'POST', body: JSON.stringify({}) })
    revalidatePath(`/${locale}/exercises`)
    return { ok: true as const }
  } catch (error) {
    return { error: error instanceof ApiError ? error.code : 'ERROR' }
  }
}
