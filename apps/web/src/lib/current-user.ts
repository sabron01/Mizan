import { apiFetch } from './api'
import type { UserProfile } from './types'

export async function getCurrentUser(): Promise<UserProfile | null> {
  try {
    return await apiFetch<UserProfile>('/auth/me')
  } catch {
    return null
  }
}
