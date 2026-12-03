'use server'

import { ApiError, apiFetch } from '@/lib/api'

export interface BackupValidation {
  ok?: boolean
  error?: string
  valid?: boolean
  version?: string
  generatedAt?: string
  counts?: Record<string, number>
  errors?: Array<{ field: string; message: string }>
}

export async function validateBackupAction(
  _locale: string,
  _previous: BackupValidation,
  formData: FormData,
): Promise<BackupValidation> {
  const file = formData.get('file')
  if (!(file instanceof File) || file.size === 0) {
    return { error: 'FILE_REQUIRED' }
  }

  let payload: unknown
  try {
    payload = JSON.parse(await file.text())
  } catch {
    return { error: 'INVALID_JSON' }
  }

  try {
    const result = await apiFetch<BackupValidation>('/backups/validate', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
    return { ok: true, ...result }
  } catch (error) {
    return { error: error instanceof ApiError ? error.code : 'ERROR' }
  }
}
