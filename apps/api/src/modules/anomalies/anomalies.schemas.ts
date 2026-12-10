import { z } from 'zod'

export const createAnomalySchema = z.object({
  meterId: z.string().uuid(),
  invoiceId: z.string().uuid().optional().nullable(),
  reconciliationRunId: z.string().uuid().optional().nullable(),
  type: z.string().trim().min(2).max(80),
  description: z.string().trim().min(5).max(3000),
})

export const listAnomaliesSchema = z.object({
  status: z.enum(['new', 'in_progress', 'pending_validation', 'closed', 'rejected']).optional(),
  meterId: z.string().uuid().optional(),
  assignedToId: z.string().uuid().optional(),
  q: z.string().trim().max(120).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
})

export const transitionAnomalySchema = z.object({
  status: z.enum(['in_progress', 'pending_validation', 'closed', 'rejected']),
  comment: z.string().trim().min(1).max(2000),
})
