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
    (val) => (val === '' || val === null || val === undefined ? undefined : Number(String(val))),
    z.number().min(0),
  ),
  unitPrice: z.preprocess(
    (val) => (val === '' || val === null || val === undefined ? undefined : Number(String(val))),
    z.number().min(0),
  ),
  position: z.coerce.number().int().min(0).default(0),
})

export const invoiceSchema = z.object({
  meterId: z.string().uuid(),
  periodId: z.string().uuid().optional().nullable(),
  invoiceDate: z.coerce.date(),
  dueDate: z.coerce.date().optional().nullable(),
  lines: z.array(invoiceLineSchema).min(1),
  paidAmount: z.preprocess(
    (val) => (val === '' || val === null || val === undefined ? undefined : Number(String(val))),
    z.number().min(0).default(0),
  ),
  sonedeInvoiceNumber: z.string().trim().max(100).optional().nullable(),
  notes: z.string().trim().max(2000).optional().nullable(),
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
