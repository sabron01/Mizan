import { z } from 'zod'

const optionalText = (max: number) => z.string().trim().max(max).nullable().optional()
const coordinate = (min: number, max: number) =>
  z.coerce.number().min(min).max(max).nullable().optional()

export const listSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  q: z.string().trim().max(120).optional(),
  status: z.enum(['active', 'stopped', 'cancelled']).optional(),
  placeId: z.string().uuid().optional(),
  categoryId: z.string().uuid().optional(),
})

export const createPlaceSchema = z.object({
  code: z.string().trim().min(1).max(40),
  nameFr: z.string().trim().min(1).max(160),
  nameAr: optionalText(160),
  categoryId: z.string().uuid(),
  addressFr: optionalText(240),
  addressAr: optionalText(240),
  administration: optionalText(160),
  district: optionalText(120),
  notes: optionalText(2000),
})

export const updatePlaceSchema = createPlaceSchema
  .partial()
  .refine((value) => Object.keys(value).length > 0)

export const createMeterSchema = z.object({
  code: z.string().trim().min(1).max(40),
  sonedeNumber: optionalText(80),
  placeId: z.string().uuid(),
  status: z.enum(['active', 'stopped', 'cancelled']).default('active'),
  installedAt: z.coerce.date().nullable().optional(),
  cancelledAt: z.coerce.date().nullable().optional(),
  latitude: coordinate(-90, 90),
  longitude: coordinate(-180, 180),
  locationVerified: z.boolean().optional(),
  notes: optionalText(2000),
})

// Le statut a son endpoint dédié pour garantir l'écriture de l'historique.
export const updateMeterSchema = createMeterSchema
  .omit({ status: true })
  .partial()
  .extend({
    version: z.number().int().min(1),
    assignmentReason: z.string().trim().min(1).max(500).optional(),
  })
  .refine((value) =>
    Object.keys(value).some((key) => !['version', 'assignmentReason'].includes(key)),
  )

export const meterStatusSchema = z.object({
  status: z.enum(['active', 'stopped', 'cancelled']),
  reason: z.string().trim().min(1).max(500),
  version: z.number().int().min(1),
})

export const meterLocationSchema = z.object({
  latitude: coordinate(-90, 90),
  longitude: coordinate(-180, 180),
  locationVerified: z.boolean().optional(),
  version: z.number().int().min(1),
})
