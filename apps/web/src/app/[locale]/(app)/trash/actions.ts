'use server'

import { revalidatePath } from 'next/cache'
import { ApiError, apiFetch } from '@/lib/api'

type TrashEntity = 'meters' | 'places' | 'readings' | 'invoices'

export async function restoreTrashAction(
  locale: string,
  entity: TrashEntity,
  id: string,
  _previous: { ok?: boolean; error?: string },
) {
  try {
    await apiFetch(`/trash/${entity}/${id}/restore`, { method: 'POST', body: JSON.stringify({}) })
    revalidatePath(`/${locale}/trash`)
    return { ok: true as const }
  } catch (error) {
    return { error: error instanceof ApiError ? error.code : 'ERROR' }
  }
}

export async function purgeTrashAction(
  locale: string,
  entity: TrashEntity,
  id: string,
  _previous: { ok?: boolean; error?: string },
) {
  try {
    await apiFetch(`/trash/${entity}/${id}/purge`, { method: 'POST', body: JSON.stringify({}) })
    revalidatePath(`/${locale}/trash`)
    return { ok: true as const }
  } catch (error) {
    return { error: error instanceof ApiError ? error.code : 'ERROR' }
  }
}
