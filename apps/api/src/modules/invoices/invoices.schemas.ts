import { z } from 'zod'

const decimal = () =>
  z.preprocess(
    (val) => (val === '' || val === null || val === undefined ? undefined : Number(String(val))),
    z.number().nullable().optional(),
  )

export const invoiceLineSchema = z.object({
  type: z.enum(['water', 'sanitation', 'fixed', 'other']),
  labelFr: z.string().trim().min(1).max(160),
  labelAr: z.string().trim().min(1).max(160).optional().nullable(),
  quantity: z.preprocess(
    (val) => (val === '' || val === null || val === undefined ? null : Number(String(val))),
    z.number().min(0).nullable(),
  ),
  unitPrice: z.preprocess(
    (val) => (val === '' || val === null || val === undefined ? undefined : Number(String(val))),
    z.number().min(0),
  ),
  amount: z.preprocess(
    (val) => (val === '' || val === null || val === undefined ? undefined : Number(String(val))),
    z.number().min(0).optional(),
  ),
  position: z.coerce.number().int().min(0).default(0),
})

export const invoiceSchema = z.object({
  meterId: z.string().uuid(),
  periodId: z.string().uuid().optional().nullable(),
  invoiceDate: z.coerce.date(),
  periodStart: z.coerce.date().optional().nullable(),
  periodEnd: z.coerce.date().optional().nullable(),
  readingMode: z.enum(['actual_index', 'estimated_index', 'no_new_index']).optional().nullable(),
  previousIndex: decimal(),
  currentIndex: decimal(),
  billedConsumptionM3: decimal(),
  waterAmount: z.preprocess(
    (val) => (val === '' || val === null || val === undefined ? undefined : Number(String(val))),
    z.number().min(0).optional(),
  ),
  dueDate: z.coerce.date().optional().nullable(),
  lines: z.array(invoiceLineSchema).min(1),
  paidAmount: z.preprocess(
    (val) => (val === '' || val === null || val === undefined ? undefined : Number(String(val))),
    z.number().min(0).default(0),
  ),
  sonedeInvoiceNumber: z.string().trim().max(100).optional().nullable(),
  notes: z.string().trim().max(2000).optional().nullable(),
}).superRefine((value, ctx) => {
  if (value.readingMode && !value.lines.some((line) => line.type === 'water')) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['lines'], message: 'WATER_LINE_REQUIRED' })
  }
  if (value.readingMode && (!value.periodStart || !value.periodEnd)) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['periodStart'], message: 'INVOICE_PERIOD_REQUIRED' })
  }
  if (value.periodStart && value.periodEnd && value.periodStart >= value.periodEnd) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['periodEnd'], message: 'INVALID_INVOICE_PERIOD' })
  }
  if (value.readingMode === 'actual_index') {
    if (value.previousIndex == null || value.currentIndex == null || value.previousIndex < 0 || value.currentIndex < 0 || value.currentIndex < value.previousIndex) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['currentIndex'], message: 'REAL_INDEX_REQUIRED' })
    }
  }
  if (value.readingMode === 'estimated_index' && value.billedConsumptionM3 == null) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['billedConsumptionM3'], message: 'ESTIMATED_QUANTITY_REQUIRED' })
  }
  if (value.readingMode === 'no_new_index' && value.billedConsumptionM3 != null) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['billedConsumptionM3'], message: 'NO_NEW_INDEX_QUANTITY_MUST_BE_UNKNOWN' })
  }
  if (value.readingMode === 'no_new_index' && value.waterAmount === undefined) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['waterAmount'], message: 'WATER_AMOUNT_REQUIRED' })
  }
  if (value.readingMode && value.readingMode !== 'no_new_index' && value.waterAmount !== undefined) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['waterAmount'], message: 'WATER_AMOUNT_IS_DERIVED' })
  }
  if (value.readingMode === 'no_new_index') {
    const waterLine = value.lines.find((line) => line.type === 'water')
    if (waterLine?.quantity != null) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['lines'], message: 'NO_NEW_INDEX_QUANTITY_MUST_BE_UNKNOWN' })
    }
    if (waterLine?.amount === undefined || (value.waterAmount !== undefined && Math.abs(waterLine.amount - value.waterAmount) > 0.001)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['lines'], message: 'WATER_LINE_AMOUNT_MISMATCH' })
    }
  }
})

export const updateInvoiceSchema = z.object({
  dueDate: z.coerce.date().optional().nullable(),
  paidAmount: z.preprocess(
    (val) => (val === '' || val === null || val === undefined ? undefined : Number(String(val))),
    z.number().min(0),
  ).optional(),
  sonedeInvoiceNumber: z.string().trim().max(100).optional().nullable(),
  notes: z.string().trim().max(2000).optional().nullable(),
}).refine((value) => Object.keys(value).length > 0, {
  message: 'Au moins un champ doit être fourni.',
})

export const invoiceStatusSchema = z.object({
  status: z.enum([
    'draft',
    'to_verify',
    'validated',
    'disputed',
    'partially_paid',
    'paid',
    'cancelled',
    'credit_note',
  ]),
  reason: z.string().trim().min(1).max(500).optional(),
})

export const invoiceReasonSchema = z.object({
  reason: z.string().trim().min(1).max(500),
})

export const recordPaymentSchema = z.object({
  amount: z.preprocess(
    (val) => (val === '' || val === null || val === undefined ? undefined : Number(String(val))),
    z.number().positive(),
  ),
  paymentDate: z.coerce.date(),
  method: z.string().trim().min(1).max(60).default('virement'),
  reference: z.string().trim().max(100).optional().nullable(),
})

export const listInvoicesSchema = z.object({
  meterId: z.string().uuid().optional(),
  periodId: z.string().uuid().optional(),
  status: z.enum([
    'draft',
    'to_verify',
    'validated',
    'disputed',
    'partially_paid',
    'paid',
    'cancelled',
    'credit_note',
  ]).optional(),
  q: z.string().trim().max(120).optional(),
  locale: z.enum(['fr', 'ar']).default('fr'),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
})
