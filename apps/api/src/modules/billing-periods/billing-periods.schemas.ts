import { z } from 'zod'

export const billingPeriodSchema = z.object({
  exerciseId: z.string().uuid(),
  code: z.string().trim().min(1).max(20),
  labelFr: z.string().trim().min(1).max(160),
  labelAr: z.string().trim().min(1).max(160),
  startDate: z.coerce.date(),
  endDate: z.coerce.date(),
})

export const updateBillingPeriodSchema = billingPeriodSchema
  .partial()
  .refine((value) => Object.keys(value).length > 0)

export const billingPeriodStatusSchema = z.object({
  status: z.enum(['open', 'closed']),
})
