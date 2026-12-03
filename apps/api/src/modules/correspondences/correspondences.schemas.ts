import { z } from 'zod'

export const correspondenceTemplateSchema = z.object({
  code: z.string().trim().min(1).max(40),
  labelFr: z.string().trim().min(1).max(160),
  labelAr: z.string().trim().min(1).max(160),
  subjectFr: z.string().trim().min(1).max(300),
  subjectAr: z.string().trim().min(1).max(300),
  bodyFr: z.string().trim().min(1).max(5000),
  bodyAr: z.string().trim().min(1).max(5000),
  attachmentType: z.string().trim().max(80).optional().nullable(),
  isActive: z.boolean().default(true),
})

export const updateCorrespondenceTemplateSchema = correspondenceTemplateSchema
  .partial()
  .refine((value) => Object.keys(value).length > 0, {
    message: 'Au moins un champ doit être fourni.',
  })

export const listCorrespondenceTemplatesSchema = z.object({
  isActive: z.boolean().optional(),
  q: z.string().trim().max(120).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
})

export const correspondenceSchema = z.object({
  templateId: z.string().uuid().optional().nullable(),
  recipientOrg: z.string().trim().min(1).max(200),
  recipientName: z.string().trim().max(160).optional().nullable(),
  meterId: z.string().uuid().optional().nullable(),
  invoiceId: z.string().uuid().optional().nullable(),
  sanitationAlertId: z.string().uuid().optional().nullable(),
  reconciliationFindingId: z.string().uuid().optional().nullable(),
  subjectFr: z.string().trim().min(1).max(300),
  subjectAr: z.string().trim().max(300).optional().nullable(),
  bodyFr: z.string().trim().min(1).max(5000),
  bodyAr: z.string().trim().max(5000).optional().nullable(),
  date: z.coerce.date(),
  responseDueDate: z.coerce.date().optional().nullable(),
})

export const updateCorrespondenceSchema = correspondenceSchema
  .omit({ date: true })
  .partial()
  .extend({ status: z.enum(['draft', 'sent']).optional() })
  .refine((value) => Object.keys(value).length > 0, {
    message: 'Au moins un champ doit être fourni.',
  })

export const listCorrespondenceSchema = z.object({
  status: z.enum(['draft', 'sent']).optional(),
  meterId: z.string().uuid().optional(),
  invoiceId: z.string().uuid().optional(),
  sanitationAlertId: z.string().uuid().optional(),
  reconciliationFindingId: z.string().uuid().optional(),
  from: z.string().trim().max(30).optional(),
  to: z.string().trim().max(30).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
})
