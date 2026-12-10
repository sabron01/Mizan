import { Injectable } from '@nestjs/common'

export interface BillingCycle {
  start: Date
  endExclusive: Date
}

const utcDate = (year: number, monthIndex: number, day = 1) =>
  new Date(Date.UTC(year, monthIndex, day))

@Injectable()
export class BillingCycleService {
  /** Calcule les cycles à partir d'une ancre mensuelle, en intervalles [début, fin). */
  generate(input: {
    startMonth: number
    cycleMonths: number
    from: Date
    count: number
  }): BillingCycle[] {
    const { startMonth, cycleMonths, count } = input
    if (!Number.isInteger(startMonth) || startMonth < 1 || startMonth > 12) {
      throw new Error('startMonth doit être compris entre 1 et 12.')
    }
    if (!Number.isInteger(cycleMonths) || cycleMonths < 1 || cycleMonths > 120) {
      throw new Error('cycleMonths doit être compris entre 1 et 120.')
    }
    const from = utcDate(input.from.getUTCFullYear(), input.from.getUTCMonth(), 1)
    const anchorMonth = startMonth - 1
    let anchor = utcDate(from.getUTCFullYear(), anchorMonth)
    if (anchor > from) anchor = utcDate(from.getUTCFullYear() - 1, anchorMonth)
    const monthDelta = (from.getUTCFullYear() - anchor.getUTCFullYear()) * 12
      + from.getUTCMonth() - anchor.getUTCMonth()
    const cycleIndex = Math.max(0, Math.floor(monthDelta / cycleMonths))
    let start = utcDate(anchor.getUTCFullYear(), anchor.getUTCMonth() + cycleIndex * cycleMonths)
    if (start < from && from >= utcDate(start.getUTCFullYear(), start.getUTCMonth() + cycleMonths)) {
      start = utcDate(start.getUTCFullYear(), start.getUTCMonth() + cycleMonths)
    }
    const cycles: BillingCycle[] = []
    for (let i = 0; i < count; i += 1) {
      const endExclusive = utcDate(start.getUTCFullYear(), start.getUTCMonth() + cycleMonths)
      cycles.push({ start, endExclusive })
      start = endExclusive
    }
    return cycles
  }

  nextBoundary(input: { startMonth: number; cycleMonths: number; effectiveFrom: Date; after: Date }): Date {
    const cycles = this.generate({ ...input, from: input.effectiveFrom, count: 48 })
    const boundary = cycles.find((cycle) => cycle.start > input.after || cycle.start.getTime() === input.after.getTime())
    if (boundary) return boundary.start
    const last = cycles[cycles.length - 1]
    return last.endExclusive
  }

  addDays(date: Date, days: number): Date {
    return utcDate(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() + days)
  }
}
