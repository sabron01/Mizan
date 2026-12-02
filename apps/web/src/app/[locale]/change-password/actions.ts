'use server'

import { redirect } from 'next/navigation'
import { changePasswordSchema } from '@mizan/shared'

import { ApiError, apiFetch } from '@/lib/api'
import { clearSessionCookies } from '@/lib/session'

export interface ChangePasswordState {
  error?: string
}

export async function changePasswordAction(
  locale: string,
  _previous: ChangePasswordState,
  formData: FormData,
): Promise<ChangePasswordState> {
  const currentPassword = String(formData.get('currentPassword') ?? '')
  const newPassword = String(formData.get('newPassword') ?? '')
  const confirmPassword = String(formData.get('confirmPassword') ?? '')

  if (newPassword !== confirmPassword) {
    return { error: 'errorMismatch' }
  }

  const parsed = changePasswordSchema.safeParse({ currentPassword, newPassword })
  if (!parsed.success) {
    return { error: 'errorPolicy' }
  }

  try {
    await apiFetch('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify(parsed.data),
    })
  } catch (error) {
    if (error instanceof ApiError && error.code === 'INVALID_PASSWORD') {
      return { error: 'errorCurrent' }
    }
    return { error: 'error' }
  }

  // Le changement révoque les jetons de rafraîchissement : on force une reconnexion.
  await clearSessionCookies()
  redirect(`/${locale}/login?changed=1`)
}
