import { z } from 'zod'

const decimal = () =>
  z.preprocess(
    (val) => (val === '' || val === null || val === undefined ? undefined : Number(String(val))),
    z.number().nullable().optional(),
  )

export const reconciliationFindingSchema = z.object({
  meterId: z.string().uuid(),
  periodId: z.string().uuid().optional().nullable(),
  readingId: z.string().uuid().optional().nullable(),
  billedQuantity: z.preprocess(
    (val) => (val === '' || val === null || val === undefined ? undefined : Number(String(val))),
    z.number().min(0),
  ),
  actualQuantity: z.preprocess(
    (val) => (val === '' || val === null || val === undefined ? undefined : Number(String(val))),
    z.number().min(0),
  ),
  unitPrice: z.preprocess(
    (val) => (val === '' || val === null || val === undefined ? undefined : Number(String(val))),
    z.number().min(0),
  ),
  status: z.enum(['pending', 'validated', 'regularized', 'claimed', 'closed']).default('pending'),
  resolutionType: z.string().trim().max(80).optional().nullable(),
  resolutionRef: z.string().trim().max(100).optional().nullable(),
  notes: z.string().trim().max(2000).optional().nullable(),
})

export const updateReconciliationFindingSchema = z.object({
  status: z.enum(['pending', 'validated', 'regularized', 'claimed', 'closed']).optional(),
  resolutionType: z.string().trim().max(80).optional().nullable(),
  resolutionRef: z.string().trim().max(100).optional().nullable(),
  notes: z.string().trim().max(2000).optional().nullable(),
}).refine((value) => Object.keys(value).length > 0, {
  message: 'Au moins un champ doit être fourni.',
})

export const listReconciliationFindingsSchema = z.object({
  meterId: z.string().uuid().optional(),
  periodId: z.string().uuid().optional(),
  status: z.enum(['pending', 'validated', 'regularized', 'claimed', 'closed']).optional(),
  q: z.string().trim().max(120).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
})

export const reconciliationThresholdSchema = z.object({
  materialityThresholdM3: z.preprocess(
    (val) => (val === '' || val === null || val === undefined ? undefined : Number(String(val))),
    z.number().min(0),
  ),
})

export const regularizeFindingSchema = z.object({
  invoiceId: z.string().uuid(),
  reason: z.string().trim().min(1).max(500),
})

export const claimFindingSchema = z.object({
  reason: z.string().trim().min(1).max(500),
})

export const createSonedeReconciliationRunSchema = z.object({
  meterId: z.string().uuid(),
  startReadingId: z.string().uuid(),
  endReadingId: z.string().uuid(),
}).refine((value) => value.startReadingId !== value.endReadingId, {
  message: 'Les lectures de départ et d’arrivée doivent être différentes.',
  path: ['endReadingId'],
})
