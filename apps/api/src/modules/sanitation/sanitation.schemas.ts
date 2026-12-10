import { z } from 'zod'

const decimal = () =>
  z.preprocess(
    (val) => (val === '' || val === null || val === undefined ? undefined : Number(String(val))),
    z.number().nullable().optional(),
  )

export const sanitationAlertSchema = z.object({
  invoiceId: z.string().uuid(),
  meterId: z.string().uuid(),
  ruleId: z.string().uuid().optional().nullable(),
  reasonFr: z.string().trim().min(1).max(500),
  reasonAr: z.string().trim().min(1).max(500).optional().nullable(),
  amount: z.preprocess(
    (val) => (val === '' || val === null || val === undefined ? undefined : Number(String(val))),
    z.number().min(0),
  ),
  assigneeId: z.string().uuid().optional().nullable(),
  notes: z.string().trim().max(2000).optional().nullable(),
})

export const updateSanitationAlertSchema = z.object({
  status: z.enum(['to_review', 'disputed', 'refunded', 'rejected']).optional(),
  assigneeId: z.string().uuid().optional().nullable(),
  claimedAmount: decimal(),
  obtainedAmount: decimal(),
  refundedAmount: decimal(),
  notes: z.string().trim().max(2000).optional().nullable(),
}).refine((value) => Object.keys(value).length > 0, {
  message: 'Au moins un champ doit être fourni.',
})

export const listSanitationAlertsSchema = z.object({
  meterId: z.string().uuid().optional(),
  invoiceId: z.string().uuid().optional(),
  status: z.enum(['to_review', 'disputed', 'refunded', 'rejected']).optional(),
  assigneeId: z.string().uuid().optional(),
  q: z.string().trim().max(120).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
})

export const sanitationRuleSchema = z.object({
  code: z.string().trim().min(1).max(40),
  labelFr: z.string().trim().min(1).max(160),
  labelAr: z.string().trim().min(1).max(160),
  type: z.string().trim().min(1).max(80),
  value: z.string().trim().min(1).max(500),
  isActive: z.boolean().default(true),
})

export const updateSanitationRuleSchema = sanitationRuleSchema
  .partial()
  .refine((value) => Object.keys(value).length > 0)

export const listSanitationRulesSchema = z.object({
  q: z.string().trim().max(120).optional(),
  isActive: z.boolean().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
})


export const meterSanitationStatusSchema = z.object({
  status: z.enum(['applicable', 'exempt', 'to_verify']),
  effectiveFrom: z.coerce.date(),
  reason: z.string().trim().max(500).optional().nullable(),
})

export const listSanitationChecksSchema = z.object({
  meterId: z.string().uuid().optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
}).refine((value) => !value.from || !value.to || value.from <= value.to, {
  message: 'La date de début doit précéder ou égaler la date de fin.',
  path: ['to'],
})
