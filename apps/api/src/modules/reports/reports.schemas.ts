import { z } from 'zod'

export const generateReportSchema = z.object({
  type: z.enum(['synthese', 'annual', 'sectoriel']).default('synthese'),
  periodFrom: z.string().trim().max(30).optional(),
  periodTo: z.string().trim().max(30).optional(),
  locale: z.enum(['fr', 'ar']).default('fr'),
})

export const getReportSchema = z.object({
  id: z.string().uuid(),
})
