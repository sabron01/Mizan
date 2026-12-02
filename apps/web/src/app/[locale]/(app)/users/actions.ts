'use server'

import { revalidatePath } from 'next/cache'
import { createUserSchema } from '@mizan/shared'

import { ApiError, apiFetch } from '@/lib/api'

export interface CreateUserState {
  ok?: boolean
  error?: string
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
