import { readingSchema } from './readings.schemas'

const base = {
  meterId: '00000000-0000-4000-8000-000000000001',
  readingDate: '2026-03-31',
}

describe('readingSchema SONEDE modes', () => {
  it('accepts real indexes and derives consumption from them', () => {
    const result = readingSchema.safeParse({
      ...base,
      source: 'field',
      previousIndex: 120,
      currentIndex: 132.5,
    })
    expect(result.success).toBe(true)
  })

  it('accepts estimated consumption without real indexes', () => {
    const result = readingSchema.safeParse({
      ...base,
      source: 'estimated',
      quantity: 8.75,
    })
    expect(result.success).toBe(true)
  })

  it('rejects an estimated reading containing real indexes', () => {
    const result = readingSchema.safeParse({
      ...base,
      source: 'estimated',
      quantity: 8.75,
      previousIndex: 120,
      currentIndex: 128.75,
    })
    expect(result.success).toBe(false)
  })

  it('rejects a real reading without both indexes', () => {
    const result = readingSchema.safeParse({
      ...base,
      source: 'field',
    })
    expect(result.success).toBe(false)
  })
})
