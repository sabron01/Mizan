'use server'

import { revalidatePath } from 'next/cache'
import { ApiError, apiFetch } from '@/lib/api'

function readTariffForm(formData: FormData) {
  const optional = (key: string) => String(formData.get(key) ?? '').trim() || null
  return {
    categoryId: String(formData.get('categoryId') ?? ''),
    exerciseId: String(formData.get('exerciseId') ?? ''),
    pricePerM3: Number(formData.get('pricePerM3') ?? 0),
    sanitationRate: Number(formData.get('sanitationRate') ?? 0),
    fixedFee: Number(formData.get('fixedFee') ?? 0),
    validFrom: String(formData.get('validFrom') ?? '') || null,
    validTo: optional('validTo'),
  }
}

export async function createTariffAction(
  locale: string,
  _previous: { ok?: boolean; error?: string },
  formData: FormData,
) {
  try {
    await apiFetch('/tariffs', { method: 'POST', body: JSON.stringify(readTariffForm(formData)) })
    revalidatePath(`/${locale}/tariffs`)
    return { ok: true as const }
  } catch (error) {
    return { error: error instanceof ApiError ? error.code : 'ERROR' }
  }
}

export async function updateTariffAction(
  locale: string,
  id: string,
  _previous: { ok?: boolean; error?: string },
  formData: FormData,
) {
  try {
    await apiFetch(`/tariffs/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(readTariffForm(formData)),
    })
    revalidatePath(`/${locale}/tariffs`)
    return { ok: true as const }
  } catch (error) {
    return { error: error instanceof ApiError ? error.code : 'ERROR' }
  }
}

export async function deleteTariffAction(
  locale: string,
  id: string,
  _previous: { ok?: boolean; error?: string },
) {
  try {
    await apiFetch(`/tariffs/${id}`, { method: 'DELETE' })
    revalidatePath(`/${locale}/tariffs`)
    return { ok: true as const }
  } catch (error) {
    return { error: error instanceof ApiError ? error.code : 'ERROR' }
  }
}
