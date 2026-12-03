import { z } from 'zod'

export const createExerciseSchema = z.object({
  year: z.coerce.number().int().min(2000).max(2100),
  label: z.string().trim().min(1).max(120),
})

export const listExercisesSchema = z.object({
  status: z.enum(['open', 'closed']).optional(),
})
