'use server'

import { revalidatePath } from 'next/cache'
import { ApiError, apiFetch } from '@/lib/api'

export async function generateReportAction(
  locale: string,
  _previous: { ok?: boolean; error?: string },
  formData: FormData,
) {
  const body = {
    type: String(formData.get('type') ?? 'synthese'),
    locale: String(formData.get('locale') ?? 'fr') as 'fr' | 'ar',
    ...(String(formData.get('periodFrom') ?? '') ? { periodFrom: String(formData.get('periodFrom')) } : {}),
    ...(String(formData.get('periodTo') ?? '') ? { periodTo: String(formData.get('periodTo')) } : {}),
  }
  try {
    await apiFetch('/reports/generate', {
      method: 'POST',
      body: JSON.stringify(body),
    })
    revalidatePath(`/${locale}/reports`)
    return { ok: true as const }
  } catch (error) {
    return { error: error instanceof ApiError ? error.code : 'ERROR' }
  }
}
