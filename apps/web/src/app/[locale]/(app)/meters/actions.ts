'use server'

import { revalidatePath } from 'next/cache'
import { ApiError, apiFetch } from '@/lib/api'

export async function createPlaceAction(
  locale: string,
  _previous: { ok?: boolean; error?: string },
  formData: FormData,
) {
  const body = {
    code: String(formData.get('code') ?? '').trim(),
    nameFr: String(formData.get('nameFr') ?? '').trim(),
    nameAr: String(formData.get('nameAr') ?? '').trim() || null,
    categoryId: String(formData.get('categoryId') ?? ''),
    district: String(formData.get('district') ?? '').trim() || null,
    administration: String(formData.get('administration') ?? '').trim() || null,
    addressFr: String(formData.get('addressFr') ?? '').trim() || null,
    addressAr: String(formData.get('addressAr') ?? '').trim() || null,
    notes: String(formData.get('notes') ?? '').trim() || null,
  }
  try {
    await apiFetch('/places', { method: 'POST', body: JSON.stringify(body) })
    revalidatePath(`/${locale}/meters`)
    return { ok: true as const }
  } catch (error) {
    return { error: error instanceof ApiError ? error.code : 'ERROR' }
  }
}

export async function createMeterAction(
  locale: string,
  _previous: { ok?: boolean; error?: string },
  formData: FormData,
) {
  const body = {
    code: String(formData.get('code') ?? '').trim(),
    sonedeNumber: String(formData.get('sonedeNumber') ?? '').trim() || null,
    placeId: String(formData.get('placeId') ?? ''),
    status: String(formData.get('status') ?? 'active'),
    installedAt: String(formData.get('installedAt') ?? '') || null,
    latitude: String(formData.get('latitude') ?? '') || null,
    longitude: String(formData.get('longitude') ?? '') || null,
    notes: String(formData.get('notes') ?? '').trim() || null,
  }
  try {
    await apiFetch('/meters', { method: 'POST', body: JSON.stringify(body) })
    revalidatePath(`/${locale}/meters`)
    return { ok: true as const }
  } catch (error) {
    return { error: error instanceof ApiError ? error.code : 'ERROR' }
  }
}

export async function changeMeterStatusAction(
  locale: string,
  meterId: string,
  _previous: { ok?: boolean; error?: string },
  formData: FormData,
) {
  const body = {
    status: String(formData.get('status') ?? ''),
    reason: String(formData.get('reason') ?? '').trim(),
    version: Number(formData.get('version')),
  }
  try {
    await apiFetch(`/meters/${meterId}/status`, {
      method: 'POST',
      body: JSON.stringify(body),
    })
    revalidatePath(`/${locale}/meters`)
    return { ok: true as const }
  } catch (error) {
    return { error: error instanceof ApiError ? error.code : 'ERROR' }
  }
}

export async function updatePlaceAction(
  locale: string,
  placeId: string,
  _previous: { ok?: boolean; error?: string },
  formData: FormData,
) {
  const body = {
    code: String(formData.get('code') ?? '').trim(),
    nameFr: String(formData.get('nameFr') ?? '').trim(),
    nameAr: String(formData.get('nameAr') ?? '').trim() || null,
    categoryId: String(formData.get('categoryId') ?? ''),
    district: String(formData.get('district') ?? '').trim() || null,
    administration: String(formData.get('administration') ?? '').trim() || null,
    addressFr: String(formData.get('addressFr') ?? '').trim() || null,
    addressAr: String(formData.get('addressAr') ?? '').trim() || null,
    notes: String(formData.get('notes') ?? '').trim() || null,
  }
  try {
    await apiFetch(`/places/${placeId}`, { method: 'PATCH', body: JSON.stringify(body) })
    revalidatePath(`/${locale}/meters`)
    return { ok: true as const }
  } catch (error) {
    return { error: error instanceof ApiError ? error.code : 'ERROR' }
  }
}

export async function updateMeterAction(
  locale: string,
  meterId: string,
  version: number,
  _previous: { ok?: boolean; error?: string },
  formData: FormData,
) {
  const body = {
    version,
    code: String(formData.get('code') ?? '').trim(),
    sonedeNumber: String(formData.get('sonedeNumber') ?? '').trim() || null,
    placeId: String(formData.get('placeId') ?? ''),
    installedAt: String(formData.get('installedAt') ?? '') || null,
    latitude: String(formData.get('latitude') ?? '') || null,
    longitude: String(formData.get('longitude') ?? '') || null,
    notes: String(formData.get('notes') ?? '').trim() || null,
    assignmentReason: String(formData.get('assignmentReason') ?? '').trim() || undefined,
  }
  try {
    await apiFetch(`/meters/${meterId}`, { method: 'PATCH', body: JSON.stringify(body) })
    revalidatePath(`/${locale}/meters`)
    return { ok: true as const }
  } catch (error) {
    return { error: error instanceof ApiError ? error.code : 'ERROR' }
  }
}
