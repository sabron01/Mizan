import { z } from 'zod'

const decimal = () =>
  z.preprocess(
    (val) => (val === '' || val === null || val === undefined ? undefined : Number(String(val))),
    z.number().nullable().optional(),
  )

const readingBaseSchema = z.object({
  meterId: z.string().uuid(),
  periodId: z.string().uuid().optional().nullable(),
  readingDate: z.coerce.date(),
  previousIndex: decimal(),
  currentIndex: decimal(),
  quantity: decimal(),
  source: z.enum(['field', 'estimated', 'import']).default('field'),
  agentId: z.string().uuid().optional().nullable(),
  notes: z.string().trim().max(2000).optional().nullable(),
})

export const readingSchema = readingBaseSchema.superRefine((value, ctx) => {
  if (value.source === 'estimated') {
    if (value.quantity === undefined || value.quantity === null || value.quantity < 0) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['quantity'], message: 'ESTIMATED_QUANTITY_REQUIRED' })
    }
    if (value.previousIndex != null || value.currentIndex != null) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['previousIndex'], message: 'ESTIMATED_READING_HAS_NO_REAL_INDEX' })
    }
  } else {
    if ((value.previousIndex != null && value.previousIndex < 0) || (value.currentIndex != null && value.currentIndex < 0)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['previousIndex'], message: 'INDEX_MUST_BE_NON_NEGATIVE' })
    }
    if (value.previousIndex == null || value.currentIndex == null) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['currentIndex'], message: 'REAL_INDEX_REQUIRED' })
    }
    if (value.quantity !== undefined && value.quantity !== null) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['quantity'], message: 'REAL_QUANTITY_IS_DERIVED' })
    }
    if (value.previousIndex != null && value.currentIndex != null && value.currentIndex < value.previousIndex) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['currentIndex'], message: 'INCONSISTENT_INDEX' })
    }
  }
})

export const updateReadingSchema = readingBaseSchema.partial().refine((value) => Object.keys(value).length > 0)

export const listReadingsSchema = z.object({
  meterId: z.string().uuid().optional(),
  periodId: z.string().uuid().optional(),
  q: z.string().trim().max(120).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
})
