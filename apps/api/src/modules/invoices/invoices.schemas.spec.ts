import { invoiceSchema } from './invoices.schemas'

const base = {
  meterId: '00000000-0000-4000-8000-000000000001',
  invoiceDate: '2026-04-01',
  periodStart: '2026-01-01',
  periodEnd: '2026-03-31',
  paidAmount: 0,
  lines: [{ type: 'water', labelFr: 'Eau', quantity: 10, unitPrice: 0.8 }],
}

describe('invoiceSchema SONEDE reading modes', () => {
  it('accepts an invoice based on real indexes', () => {
    const result = invoiceSchema.safeParse({
      ...base,
      readingMode: 'actual_index',
      previousIndex: 100,
      currentIndex: 110,
      billedConsumptionM3: 10,
    })
    expect(result.success).toBe(true)
  })

  it('accepts an estimated quantity without real indexes', () => {
    const result = invoiceSchema.safeParse({
      ...base,
      readingMode: 'estimated_index',
      billedConsumptionM3: 5.5,
      lines: [{ type: 'water', labelFr: 'Eau', quantity: 5.5, unitPrice: 0.8 }],
    })
    expect(result.success).toBe(true)
  })

  it('accepts a no-new-index invoice with unknown quantity and known water amount', () => {
    const result = invoiceSchema.safeParse({
      ...base,
      readingMode: 'no_new_index',
      billedConsumptionM3: null,
      waterAmount: 24.5,
      lines: [{ type: 'water', labelFr: 'Eau', quantity: null, unitPrice: 0, amount: 24.5 }],
    })
    expect(result.success).toBe(true)
  })

  it('rejects a no-new-index invoice without its SONEDE water amount', () => {
    const result = invoiceSchema.safeParse({
      ...base,
      readingMode: 'no_new_index',
      billedConsumptionM3: null,
      lines: [{ type: 'water', labelFr: 'Eau', quantity: null, unitPrice: 0 }],
    })
    expect(result.success).toBe(false)
  })
  it('rejects a quantity on a no-new-index invoice line', () => {
    const result = invoiceSchema.safeParse({
      ...base,
      readingMode: 'no_new_index',
      billedConsumptionM3: null,
      waterAmount: 24.5,
      lines: [{ type: 'water', labelFr: 'Eau', quantity: 10, unitPrice: 0, amount: 24.5 }],
    })
    expect(result.success).toBe(false)
  })

})
