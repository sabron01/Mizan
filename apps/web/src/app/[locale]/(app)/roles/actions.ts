'use server'

import { revalidatePath } from 'next/cache'
import { updateRolePermissionsSchema } from '@mizan/shared'

import { ApiError, apiFetch } from '@/lib/api'

export interface SavePermissionsResult {
  ok?: boolean
  error?: string
}

export async function saveRolePermissionsAction(
  locale: string,
  roleCode: string,
  permissions: string[],
): Promise<SavePermissionsResult> {
  const parsed = updateRolePermissionsSchema.safeParse({ permissions })
  if (!parsed.success) {
    return { error: 'INVALID' }
  }

  try {
    await apiFetch(`/roles/${roleCode}/permissions`, {
      method: 'PUT',
      body: JSON.stringify(parsed.data),
    })
  } catch (error) {
    return { error: error instanceof ApiError ? error.code : 'ERROR' }
  }

  revalidatePath(`/${locale}/roles`)
  return { ok: true }
}
