import type { z } from 'zod'
import {
  changePasswordSchema,
  loginSchema,
  refreshSchema,
  updateProfileSchema,
} from '@mizan/shared'

export type LoginInput = z.infer<typeof loginSchema>
export type RefreshInput = z.infer<typeof refreshSchema>
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>
