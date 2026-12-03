import { z } from 'zod'

const decimal = (min = 0) =>
  z.preprocess(
    (val) => (val === '' || val === null || val === undefined ? undefined : Number(String(val))),
    z.number().min(min),
  )

export const createTariffSchema = z.object({
  categoryId: z.string().uuid(),
  exerciseId: z.string().uuid(),
  pricePerM3: decimal(0),
  sanitationRate: decimal(0),
  fixedFee: decimal(0).optional(),
  validFrom: z.coerce.date(),
  validTo: z.coerce.date().optional().nullable(),
})

export const updateTariffSchema = z
  .object({
    categoryId: z.string().uuid().optional(),
    exerciseId: z.string().uuid().optional(),
    pricePerM3: decimal(0).optional(),
    sanitationRate: decimal(0).optional(),
    fixedFee: decimal(0).optional(),
    validFrom: z.coerce.date().optional(),
    validTo: z.coerce.date().optional().nullable(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: 'Au moins un champ doit être fourni.',
  })

export const listTariffsSchema = z.object({
  categoryId: z.string().uuid().optional(),
  exerciseId: z.string().uuid().optional(),
})
