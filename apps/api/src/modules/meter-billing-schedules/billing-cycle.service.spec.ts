import { BillingCycleService } from './billing-cycle.service'

describe('BillingCycleService', () => {
  const service = new BillingCycleService()

  it('génère des cycles trimestriels de janvier à mars', () => {
    const result = service.generate({
      startMonth: 1, cycleMonths: 3, from: new Date('2026-01-01T00:00:00.000Z'), count: 2,
    })
    expect(result.map((cycle) => [
      cycle.start.toISOString().slice(0, 10),
      cycle.endExclusive.toISOString().slice(0, 10),
    ])).toEqual([['2026-01-01', '2026-04-01'], ['2026-04-01', '2026-07-01']])
  })

  it('gère un cycle qui traverse le changement d’année', () => {
    const result = service.generate({
      startMonth: 12, cycleMonths: 3, from: new Date('2026-12-01T00:00:00.000Z'), count: 2,
    })
    expect(result.map((cycle) => cycle.endExclusive.toISOString().slice(0, 10)))
      .toEqual(['2027-03-01', '2027-06-01'])
  })

  it('reprend au cycle contenant la date de référence', () => {
    const result = service.generate({
      startMonth: 1, cycleMonths: 3, from: new Date('2026-02-15T00:00:00.000Z'), count: 1,
    })
    expect(result[0].start.toISOString().slice(0, 10)).toBe('2026-01-01')
  })
})
