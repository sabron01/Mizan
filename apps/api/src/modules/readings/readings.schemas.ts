import { z } from 'zod'

const decimal = () =>
  z.preprocess(
    (val) => (val === '' || val === null || val === undefined ? undefined : Number(String(val))),
    z.number().nullable().optional(),
  )

export const readingSchema = z.object({
  meterId: z.string().uuid(),
  periodId: z.string().uuid().optional().nullable(),
  readingDate: z.coerce.date(),
  previousIndex: decimal(),
  currentIndex: decimal(),
  source: z.enum(['field', 'estimated', 'import']).default('field'),
  agentId: z.string().uuid().optional().nullable(),
  notes: z.string().trim().max(2000).optional().nullable(),
})

export const updateReadingSchema = readingSchema.partial().refine((value) => Object.keys(value).length > 0)

export const listReadingsSchema = z.object({
  meterId: z.string().uuid().optional(),
  periodId: z.string().uuid().optional(),
  q: z.string().trim().max(120).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
})
