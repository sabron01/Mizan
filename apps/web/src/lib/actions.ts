'use server'

import { redirect } from 'next/navigation'
import { cookies } from 'next/headers'

import { apiFetch } from './api'
import { REFRESH_COOKIE } from './auth-cookies'
import { clearSessionCookies } from './session'

export async function logoutAction(locale: string): Promise<void> {
  const store = await cookies()
  const refreshToken = store.get(REFRESH_COOKIE)?.value

  try {
    await apiFetch('/auth/logout', {
      method: 'POST',
      body: JSON.stringify({ refreshToken }),
    })
  } catch {
    // La session est peut-être déjà expirée : on nettoie malgré tout.
  }

  await clearSessionCookies()
  redirect(`/${locale}/login`)
}
