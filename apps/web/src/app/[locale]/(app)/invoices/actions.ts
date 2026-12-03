'use server'

import { revalidatePath } from 'next/cache'
import { ApiError, apiFetch } from '@/lib/api'

export async function validateInvoiceAction(
  locale: string,
  id: string,
  _previous: { ok?: boolean; error?: string },
) {
  try {
    await apiFetch(`/invoices/${id}/validate`, {
      method: 'POST',
      body: JSON.stringify({ status: 'validated' }),
    })
    revalidatePath(`/${locale}/invoices`)
    revalidatePath(`/${locale}/invoices/${id}`)
    return { ok: true as const }
  } catch (error) {
    return { error: error instanceof ApiError ? error.code : 'ERROR' }
  }
}
