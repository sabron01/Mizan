import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common'
import { Prisma } from '@prisma/client'
import { PrismaService } from '../../prisma/prisma.service'
import { AuditService } from '../audit/audit.service'

type CreateRunInput = { meterId: string; startReadingId: string; endReadingId: string }

@Injectable()
export class SonedeReconciliationService {
  constructor(private readonly prisma: PrismaService, private readonly audit: AuditService) {}

  async createRun(input: CreateRunInput, actorId: string) {
    const meter = await this.prisma.meter.findUnique({
      where: { id: input.meterId },
      include: { place: { select: { categoryId: true } } },
    })
    if (!meter) throw new NotFoundException({ code: 'METER_NOT_FOUND', message: 'Compteur introuvable.' })

    const [start, end] = await Promise.all([
      this.prisma.reading.findFirst({ where: { id: input.startReadingId, meterId: input.meterId, deletedAt: null } }),
      this.prisma.reading.findFirst({ where: { id: input.endReadingId, meterId: input.meterId, deletedAt: null } }),
    ])
    if (!start || !end) throw new NotFoundException({ code: 'READING_NOT_FOUND', message: 'Lecture introuvable pour ce compteur.' })
    for (const reading of [start, end]) {
      if (reading.source === 'estimated' || reading.currentIndex === null) {
        throw new BadRequestException({ code: 'REAL_READING_REQUIRED', message: 'Le rapprochement exige deux lectures réelles avec index.' })
      }
    }
    if (start.readingDate >= end.readingDate) {
      throw new BadRequestException({ code: 'INVALID_READING_SEQUENCE', message: 'La lecture de départ doit précéder la lecture d’arrivée.' })
    }
    if (start.currentIndex === null || end.currentIndex === null) {
      throw new BadRequestException({ code: 'REAL_READING_REQUIRED', message: 'Les deux index réels sont obligatoires.' })
    }
    // Keep the validated non-null indexes in local variables for TypeScript narrowing.
    const startIndex = start.currentIndex
    const endIndex = end.currentIndex
    if (new Prisma.Decimal(endIndex).lt(startIndex)) {
      throw new BadRequestException({ code: 'NEGATIVE_ACTUAL_CONSUMPTION', message: 'Le nouvel index est inférieur à l’ancien index.' })
    }

    const realReadings = await this.prisma.reading.findMany({
      where: { meterId: input.meterId, deletedAt: null, source: { in: ['field', 'import'] }, currentIndex: { not: null } },
      orderBy: [{ readingDate: 'asc' }, { createdAt: 'asc' }],
      select: { id: true, readingDate: true },
    })
    const startPosition = realReadings.findIndex((r) => r.id === start.id)
    if (startPosition < 0 || realReadings[startPosition + 1]?.id !== end.id) {
      throw new BadRequestException({ code: 'READINGS_NOT_CONSECUTIVE', message: 'Les deux lectures doivent être consécutives parmi les lectures réelles.' })
    }

    const invoices = await this.prisma.invoice.findMany({
      where: {
        meterId: input.meterId,
        deletedAt: null,
        periodEnd: { gt: start.readingDate, lte: end.readingDate },
      },
      orderBy: [{ periodEnd: 'asc' }, { invoiceDate: 'asc' }],
      include: { tariffSnapshots: { orderBy: { version: 'desc' }, take: 1 } },
    })
    if (invoices.length === 0) {
      throw new BadRequestException({ code: 'INVOICE_SEQUENCE_EMPTY', message: 'Aucune facture ne couvre l’intervalle entre ces deux lectures.' })
    }

    const actual = new Prisma.Decimal(endIndex).minus(startIndex)
    const billedAmount = invoices.reduce((sum, invoice) => sum.plus(invoice.waterAmount), new Prisma.Decimal(0))
    const intermediate = invoices.slice(0, -1)
    const closingInvoice = invoices[invoices.length - 1]
    let manualReview = false
    const allocations: Array<{ invoice: (typeof invoices)[number]; quantity: Prisma.Decimal | null; manual: boolean }> = []

    let knownIntermediateTotal = new Prisma.Decimal(0)
    for (const invoice of intermediate) {
      const known = invoice.billedConsumptionM3
      if (known === null) {
        manualReview = true
        allocations.push({ invoice, quantity: null, manual: true })
      } else {
        const quantity = new Prisma.Decimal(known)
        knownIntermediateTotal = knownIntermediateTotal.plus(quantity)
        allocations.push({ invoice, quantity, manual: false })
      }
    }

    const remaining = actual.minus(knownIntermediateTotal)
    if (remaining.lt(0)) {
      manualReview = true
      allocations.push({ invoice: closingInvoice, quantity: null, manual: true })
    } else if (intermediate.some((item) => item.billedConsumptionM3 === null)) {
      allocations.push({ invoice: closingInvoice, quantity: null, manual: true })
    } else {
      allocations.push({ invoice: closingInvoice, quantity: remaining, manual: false })
    }

    const tariffSelections: Array<{ gridId: string; invoiceId: string }> = []
    const prepared: Array<{
      invoice: (typeof invoices)[number]
      quantity: Prisma.Decimal | null
      billedAmount: Prisma.Decimal
      theoretical: Prisma.Decimal | null
      gridId: string | null
      bandId: string | null
      price: Prisma.Decimal | null
      manual: boolean
    }> = []

    for (const allocation of allocations) {
      const invoice = allocation.invoice
      let manual = allocation.manual
      let gridId: string | null = null
      let bandId: string | null = null
      let price: Prisma.Decimal | null = null
      let theoretical: Prisma.Decimal | null = null

      if (allocation.quantity !== null) {
        const effectiveDate = invoice.periodStart ?? invoice.invoiceDate
        const grids = await this.prisma.tariffGrid.findMany({
          where: {
            validFrom: { lte: effectiveDate },
            AND: [{ OR: [{ validTo: null }, { validTo: { gt: effectiveDate } }] }],
            OR: [
              { meterId: input.meterId },
              { meterId: null, categoryId: meter.place.categoryId },
            ],
          },
          include: { bands: { orderBy: { position: 'asc' } } },
          orderBy: { validFrom: 'desc' },
        })
        const individual = grids.filter((grid) => grid.meterId === input.meterId)
        const category = grids.filter((grid) => grid.meterId === null && grid.categoryId === meter.place.categoryId)
        const candidates = individual.length ? individual : category
        if (candidates.length !== 1) {
          manual = true
        } else {
          const grid = candidates[0]
          const matchingBands = grid.bands.filter((band) =>
            band.maxConsumptionM3 === null || allocation.quantity!.lte(band.maxConsumptionM3),
          )
          const band = matchingBands[0]
          if (!band) {
            manual = true
          } else {
            gridId = grid.id
            bandId = band.id
            price = new Prisma.Decimal(band.pricePerM3)
            theoretical = allocation.quantity.mul(price).toDecimalPlaces(3, Prisma.Decimal.ROUND_HALF_UP)
            tariffSelections.push({ gridId, invoiceId: invoice.id })
          }
        }
      } else {
        manual = true
      }

      if (manual) manualReview = true
      prepared.push({
        invoice,
        quantity: allocation.quantity,
        billedAmount: new Prisma.Decimal(invoice.waterAmount),
        theoretical,
        gridId,
        bandId,
        price,
        manual,
      })
    }

    // A tariff change inside a span without an intermediate real index cannot be split reliably.
    if (new Set(tariffSelections.map((item) => item.gridId)).size > 1) {
      manualReview = true
      const closing = prepared[prepared.length - 1]
      closing.manual = true
      closing.quantity = null
      closing.theoretical = null
      closing.gridId = null
      closing.bandId = null
      closing.price = null
    }

    const theoreticalComplete = prepared.every((item) => item.theoretical !== null)
    const theoreticalTotal = theoreticalComplete
      ? prepared.reduce((sum, item) => sum.plus(item.theoretical!), new Prisma.Decimal(0))
      : null
    const difference = theoreticalTotal === null ? null : billedAmount.minus(theoreticalTotal)

    const result = await this.prisma.$transaction(async (tx) => {
      const run = await tx.reconciliationRun.create({
        data: {
          meterId: input.meterId,
          startReadingId: start.id,
          endReadingId: end.id,
          startIndex: new Prisma.Decimal(startIndex),
          endIndex: new Prisma.Decimal(endIndex),
          actualConsumptionM3: actual,
          billedWaterAmount: billedAmount,
          theoreticalWaterAmount: theoreticalTotal,
          differenceAmount: difference,
          status: manualReview ? 'manual_review' : 'calculated',
          requiresManualReview: manualReview,
        },
      })

      const runInvoices = []
      for (const item of prepared) {
        let snapshotId: string | null = null
        if (item.gridId && item.bandId && item.quantity && item.price && item.theoretical) {
          const latest = await tx.invoiceTariffSnapshot.findFirst({
            where: { invoiceId: item.invoice.id },
            orderBy: { version: 'desc' },
            select: { version: true },
          })
          const snapshot = await tx.invoiceTariffSnapshot.create({
            data: {
              invoiceId: item.invoice.id,
              tariffGridId: item.gridId,
              tariffBandId: item.bandId,
              version: (latest?.version ?? 0) + 1,
              quantityM3: item.quantity,
              pricePerM3: item.price,
              theoreticalWaterAmount: item.theoretical,
            },
          })
          snapshotId = snapshot.id
        }
        runInvoices.push(await tx.reconciliationRunInvoice.create({
          data: {
            reconciliationRunId: run.id,
            invoiceId: item.invoice.id,
            meterId: input.meterId,
            billedConsumptionM3: item.invoice.billedConsumptionM3,
            allocatedActualConsumptionM3: item.quantity,
            billedWaterAmount: item.billedAmount,
            theoreticalWaterAmount: item.theoretical,
            tariffSnapshotId: snapshotId,
            requiresManualReview: item.manual,
          },
        }))
      }

      for (const item of prepared) {
        if (item.quantity !== null) {
          await tx.invoice.update({
            where: { id: item.invoice.id },
            data: { actualConsumptionM3: item.quantity },
          })
        }
      }
      return { ...run, invoices: runInvoices }
    })

    await this.audit.log({
      actorId,
      action: 'sonede_reconciliation.calculated',
      entityType: 'reconciliation_run',
      entityId: result.id,
      after: {
        meterId: input.meterId,
        startReadingId: start.id,
        endReadingId: end.id,
        actualConsumptionM3: actual.toString(),
        billedWaterAmount: billedAmount.toString(),
        theoreticalWaterAmount: theoreticalTotal?.toString() ?? null,
        requiresManualReview: manualReview,
      },
    })
    return result
  }

  async listAllRuns() {
    return this.prisma.reconciliationRun.findMany({
      include: {
        meter: { select: { id: true, code: true, sonedeNumber: true } },
        startReading: true,
        endReading: true,
        _count: { select: { invoices: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    })
  }

  async listRuns(meterId: string) {
    const meter = await this.prisma.meter.findUnique({ where: { id: meterId }, select: { id: true } })
    if (!meter) throw new NotFoundException({ code: 'METER_NOT_FOUND', message: 'Compteur introuvable.' })
    return this.prisma.reconciliationRun.findMany({
      where: { meterId },
      include: {
        startReading: true,
        endReading: true,
        _count: { select: { invoices: true } },
      },
      orderBy: { createdAt: 'desc' },
    })
  }

  async getRun(id: string) {
    const run = await this.prisma.reconciliationRun.findUnique({
      where: { id },
      include: {
        meter: { select: { id: true, code: true, sonedeNumber: true } },
        startReading: true,
        endReading: true,
        invoices: { include: { invoice: true, tariffSnapshot: true } },
      },
    })
    if (!run) throw new NotFoundException({ code: 'RECONCILIATION_RUN_NOT_FOUND', message: 'Rapprochement introuvable.' })
    return run
  }
}
