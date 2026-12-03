'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { ApiError, apiFetch } from '@/lib/api'

export async function createPeriodAction(
  locale: string,
  _previous: { error?: string },
  formData: FormData,
) {
  const body = {
    exerciseId: String(formData.get('exerciseId') ?? ''),
    code: String(formData.get('code') ?? '').trim(),
    labelFr: String(formData.get('labelFr') ?? '').trim(),
    labelAr: String(formData.get('labelAr') ?? '').trim(),
    startDate: String(formData.get('startDate') ?? ''),
    endDate: String(formData.get('endDate') ?? ''),
  }

  try {
    await apiFetch('/billing-periods', { method: 'POST', body: JSON.stringify(body) })
  } catch (error) {
    return { error: error instanceof ApiError ? error.code : 'ERROR' }
  }

  revalidatePath(`/${locale}/billing-periods`)
  redirect(`/${locale}/billing-periods`)
}

export async function updatePeriodAction(
  locale: string,
  id: string,
  _previous: { error?: string },
  formData: FormData,
) {
  const body = {
    exerciseId: String(formData.get('exerciseId') ?? ''),
    code: String(formData.get('code') ?? '').trim(),
    labelFr: String(formData.get('labelFr') ?? '').trim(),
    labelAr: String(formData.get('labelAr') ?? '').trim(),
    startDate: String(formData.get('startDate') ?? ''),
    endDate: String(formData.get('endDate') ?? ''),
  }

  try {
    await apiFetch(`/billing-periods/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    })
  } catch (error) {
    return { error: error instanceof ApiError ? error.code : 'ERROR' }
  }

  revalidatePath(`/${locale}/billing-periods`)
  revalidatePath(`/${locale}/billing-periods/${id}`)
  redirect(`/${locale}/billing-periods/${id}`)
}

export async function changePeriodStatusAction(
  locale: string,
  id: string,
  status: 'open' | 'closed',
  _previous: { ok?: boolean; error?: string },
) {
  try {
    await apiFetch(`/billing-periods/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    })
    revalidatePath(`/${locale}/billing-periods`)
    revalidatePath(`/${locale}/billing-periods/${id}`)
    return { ok: true as const }
  } catch (error) {
    return { error: error instanceof ApiError ? error.code : 'ERROR' }
  }
}
