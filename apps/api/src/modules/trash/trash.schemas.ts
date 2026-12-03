import { z } from 'zod'

export const trashEntitySchema = z.enum(['meters', 'places', 'readings', 'invoices'])

export type TrashEntity = z.infer<typeof trashEntitySchema>
