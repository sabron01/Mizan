import { z } from 'zod'

export const localeSchema = z.enum(['fr', 'ar'])

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
})

export const idSchema = z.string().uuid()

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1, 'Mot de passe requis'),
  locale: localeSchema.default('fr'),
})

export const refreshSchema = z.object({
  refreshToken: z.string().min(10),
})

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1),
    newPassword: z
      .string()
      .min(12, '12 caractères minimum')
      .regex(/[a-z]/, 'Une minuscule est requise')
      .regex(/[A-Z]/, 'Une majuscule est requise')
      .regex(/[0-9]/, 'Un chiffre est requis')
      .regex(/[^A-Za-z0-9]/, 'Un caractère spécial est requis'),
  })
  .strict()

export const updateProfileSchema = z
  .object({
    firstName: z.string().trim().min(1).max(80).optional(),
    lastName: z.string().trim().min(1).max(80).optional(),
    phone: z.string().trim().max(30).nullish(),
    locale: localeSchema.optional(),
  })
  .strict()

export const createUserSchema = z
  .object({
    email: z.string().trim().toLowerCase().email(),
    firstName: z.string().trim().min(1).max(80),
    lastName: z.string().trim().min(1).max(80),
    phone: z.string().trim().max(30).nullish(),
    locale: localeSchema.default('fr'),
    password: z
      .string()
      .min(12, '12 caractères minimum')
      .regex(/[a-z]/, 'Une minuscule est requise')
      .regex(/[A-Z]/, 'Une majuscule est requise')
      .regex(/[0-9]/, 'Un chiffre est requis')
      .regex(/[^A-Za-z0-9]/, 'Un caractère spécial est requis'),
    roles: z.array(z.string().min(1)).min(1, 'Au moins un rôle est requis'),
  })
  .strict()

export const updateUserSchema = z
  .object({
    firstName: z.string().trim().min(1).max(80).optional(),
    lastName: z.string().trim().min(1).max(80).optional(),
    phone: z.string().trim().max(30).nullish(),
    locale: localeSchema.optional(),
    isActive: z.boolean().optional(),
    roles: z.array(z.string().min(1)).min(1).optional(),
  })
  .strict()

export const updateRolePermissionsSchema = z
  .object({
    permissions: z.array(z.string().min(1)),
  })
  .strict()

export const listQuerySchema = paginationSchema.extend({
  q: z.string().trim().max(120).optional(),
  sort: z.string().max(60).optional(),
})

export const updateSettingsSchema = z.record(z.string(), z.unknown())

export type LoginInput = z.infer<typeof loginSchema>
export type CreateUserInput = z.infer<typeof createUserSchema>
export type UpdateUserInput = z.infer<typeof updateUserSchema>
