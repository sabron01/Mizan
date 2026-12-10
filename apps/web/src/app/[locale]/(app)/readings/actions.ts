'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { ApiError, apiFetch } from '@/lib/api'
import { getCurrentUser } from '@/lib/current-user'

export async function createReadingAction(
  locale: string,
  _previous: { error?: string },
  formData: FormData,
) {
  const user = await getCurrentUser()
  const periodId = String(formData.get('periodId') ?? '')
  const body = {
    meterId: String(formData.get('meterId') ?? ''),
    periodId: periodId || null,
    readingDate: String(formData.get('readingDate') ?? ''),
    previousIndex: formData.get('previousIndex') ? Number(formData.get('previousIndex')) : null,
    currentIndex: formData.get('currentIndex') ? Number(formData.get('currentIndex')) : null,
    quantity: formData.get('quantity') ? Number(formData.get('quantity')) : null,
    source: String(formData.get('source') ?? 'field'),
    agentId: user?.id ?? null,
    notes: String(formData.get('notes') ?? '').trim() || null,
  }

  try {
    await apiFetch('/readings', { method: 'POST', body: JSON.stringify(body) })
  } catch (error) {
    return { error: error instanceof ApiError ? error.code : 'ERROR' }
  }

  revalidatePath(`/${locale}/readings`)
  redirect(`/${locale}/readings`)
}
