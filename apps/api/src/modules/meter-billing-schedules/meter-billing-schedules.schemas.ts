import { z } from 'zod'

export const meterIdSchema = z.string().uuid()
export const scheduleListSchema = z.object({
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
})
export const createScheduleSchema = z.object({
  startMonth: z.number().int().min(1).max(12),
  cycleMonths: z.number().int().min(1).max(120).default(3),
  effectiveFrom: z.coerce.date().optional(),
  reason: z.string().trim().max(500).nullable().optional(),
})
export const previewScheduleSchema = z.object({
  startMonth: z.coerce.number().int().min(1).max(12),
  cycleMonths: z.coerce.number().int().min(1).max(120).default(3),
  from: z.coerce.date().optional(),
  count: z.coerce.number().int().min(1).max(24).default(8),
})
