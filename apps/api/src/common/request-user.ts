import type { Locale } from '@mizan/shared'

export interface RequestUser {
  id: string
  email: string
  firstName: string
  lastName: string
  locale: Locale
  roles: string[]
  permissions: Set<string>
}

export interface RequestWithUser {
  user?: RequestUser
  ip?: string
  headers: Record<string, string | string[] | undefined>
}
