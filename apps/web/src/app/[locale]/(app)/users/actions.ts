'use server'

import { revalidatePath } from 'next/cache'
import { createUserSchema, updateUserSchema } from '@mizan/shared'

import { ApiError, apiFetch } from '@/lib/api'

export interface CreateUserState {
  ok?: boolean
  error?: string
}

export interface ActionResult {
  ok?: boolean
  error?: string
}

export interface ResetPasswordResult extends ActionResult {
  password?: string
}

function errorCode(error: unknown): string {
  return error instanceof ApiError ? error.code : 'ERROR'
}

export async function createUserAction(
  locale: string,
  _previous: CreateUserState,
  formData: FormData,
): Promise<CreateUserState> {
  const payload = {
    email: String(formData.get('email') ?? '').trim().toLowerCase(),
    firstName: String(formData.get('firstName') ?? '').trim(),
    lastName: String(formData.get('lastName') ?? '').trim(),
    password: String(formData.get('password') ?? ''),
    locale,
    roles: formData.getAll('roles').map(String).filter(Boolean),
  }

  const parsed = createUserSchema.safeParse(payload)
  if (!parsed.success) {
    return { error: 'error' }
  }

  try {
    await apiFetch('/users', {
      method: 'POST',
      body: JSON.stringify(parsed.data),
    })
  } catch (error) {
    if (error instanceof ApiError && error.code === 'DUPLICATE') {
      return { error: 'error' }
    }
    return { error: 'error' }
  }

  revalidatePath(`/${locale}/users`)
  return { ok: true }
}

export async function updateUserAction(
  locale: string,
  userId: string,
  formData: FormData,
): Promise<ActionResult> {
  const parsed = updateUserSchema.safeParse({
    firstName: String(formData.get('firstName') ?? '').trim(),
    lastName: String(formData.get('lastName') ?? '').trim(),
    phone: String(formData.get('phone') ?? '').trim() || null,
    isActive: formData.get('isActive') === 'on',
    roles: formData.getAll('roles').map(String).filter(Boolean),
  })

  if (!parsed.success) {
    return { error: 'INVALID' }
  }

  try {
    await apiFetch(`/users/${userId}`, {
      method: 'PATCH',
      body: JSON.stringify(parsed.data),
    })
  } catch (error) {
    return { error: errorCode(error) }
  }

  revalidatePath(`/${locale}/users`)
  return { ok: true }
}

export async function resetPasswordAction(
  locale: string,
  userId: string,
): Promise<ResetPasswordResult> {
  try {
    const result = await apiFetch<{ password: string }>(`/users/${userId}/reset-password`, {
      method: 'POST',
      body: JSON.stringify({}),
    })
    revalidatePath(`/${locale}/users`)
    return { ok: true, password: result.password }
  } catch (error) {
    return { error: errorCode(error) }
  }
}

export async function deleteUserAction(locale: string, userId: string): Promise<ActionResult> {
  try {
    await apiFetch(`/users/${userId}`, { method: 'DELETE' })
  } catch (error) {
    return { error: errorCode(error) }
  }

  revalidatePath(`/${locale}/users`)
  return { ok: true }
}
