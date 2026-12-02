'use server'

import { redirect } from 'next/navigation'

import { ApiError, apiFetchPublic } from '@/lib/api'
import { setSessionCookies } from '@/lib/session'

interface LoginResponse {
  accessToken: string
  refreshToken: string
  user: { mustChangePassword: boolean }
}

export async function loginAction(
  locale: string,
  _previous: { error?: string },
  formData: FormData,
): Promise<{ error?: string }> {
  const email = String(formData.get('email') ?? '').trim()
  const password = String(formData.get('password') ?? '')

  if (!email || !password) {
    return { error: 'error' }
  }

  let mustChangePassword = false

  try {
    const data = await apiFetchPublic<LoginResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password, locale }),
    })
    await setSessionCookies(data.accessToken, data.refreshToken)
    mustChangePassword = data.user.mustChangePassword
  } catch (error) {
    if (error instanceof ApiError) {
      if (error.code === 'ACCOUNT_LOCKED') return { error: 'errorLocked' }
      if (error.code === 'ACCOUNT_DISABLED') return { error: 'errorDisabled' }
    }
    return { error: 'error' }
  }

  redirect(`/${locale}/${mustChangePassword ? 'change-password' : 'dashboard'}`)
}
