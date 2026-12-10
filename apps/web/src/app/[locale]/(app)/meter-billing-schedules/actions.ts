'use server'

import { revalidatePath } from 'next/cache'
import { ApiError, apiFetch } from '@/lib/api'

export async function createMeterScheduleAction(
  locale: string,
  meterId: string,
  _previous: { ok?: boolean; error?: string },
  formData: FormData,
) {
  const body = {
    startMonth: Number(formData.get('startMonth')),
    cycleMonths: Number(formData.get('cycleMonths')),
    reason: String(formData.get('reason') ?? '').trim() || null,
  }
  try {
    await apiFetch(`/meters/${meterId}/billing-schedules`, {
      method: 'POST',
      body: JSON.stringify(body),
    })
    revalidatePath(`/${locale}/meter-billing-schedules`)
    revalidatePath(`/${locale}/meters`)
    return { ok: true as const }
  } catch (error) {
    return { error: error instanceof ApiError ? error.code : 'ERROR' }
  }
}
