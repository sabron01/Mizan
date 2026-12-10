import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common'
import { z } from 'zod'
import { Prisma } from '@prisma/client'
import { PrismaService } from '../../prisma/prisma.service'
import { AuditService } from '../audit/audit.service'
import {
  invoiceSchema,
  updateInvoiceSchema,
  invoiceStatusSchema,
  invoiceLineSchema,
  recordPaymentSchema,
} from './invoices.schemas'

type InvoiceInput = z.infer<typeof invoiceSchema>
type InvoiceUpdate = z.infer<typeof updateInvoiceSchema>
type InvoiceStatusInput = z.infer<typeof invoiceStatusSchema>
type InvoiceLineInput = z.infer<typeof invoiceLineSchema>
type RecordPaymentInput = z.infer<typeof recordPaymentSchema>

const VALID_TRANSITIONS: Record<string, string[]> = {
  draft: ['to_verify', 'cancelled'],
  to_verify: ['validated', 'draft', 'cancelled'],
  validated: ['partially_paid', 'paid', 'disputed', 'cancelled', 'credit_note'],
  disputed: ['validated', 'cancelled', 'credit_note'],
  partially_paid: ['paid', 'disputed', 'cancelled', 'credit_note'],
  paid: ['cancelled', 'credit_note'],
  cancelled: [],
  credit_note: [],
}

const REASON_REQUIRED_STATUSES = new Set(['disputed', 'cancelled', 'credit_note'])

@Injectable()
export class InvoicesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async list(params: {
    meterId?: string
    periodId?: string
    status?: string
    q?: string
    page?: number
    pageSize?: number
  }) {
    const where: Prisma.InvoiceWhereInput = {
      ...(params.meterId ? { meterId: params.meterId } : {}),
      ...(params.periodId ? { periodId: params.periodId } : {}),
      ...(params.status ? { status: params.status as any } : {}),
      ...(params.q
        ? {
            OR: [
              { number: { contains: params.q, mode: 'insensitive' } },
              { sonedeInvoiceNumber: { contains: params.q, mode: 'insensitive' } },
              { meter: { code: { contains: params.q, mode: 'insensitive' } } },
            ],
          }
        : {}),
      deletedAt: null,
    }
    const page = params.page ?? 1
    const pageSize = params.pageSize ?? 20
    const [data, total] = await this.prisma.$transaction([
      this.prisma.invoice.findMany({
        where,
        include: {
          meter: {
            select: {
              id: true,
              code: true,
              sonedeNumber: true,
              place: { select: { code: true, nameFr: true, nameAr: true } },
            },
          },
          period: { select: { id: true, code: true, labelFr: true, labelAr: true } },
          createdBy: { select: { id: true, firstName: true, lastName: true } },
          validatedBy: { select: { id: true, firstName: true, lastName: true } },
          lines: { orderBy: { position: 'asc' } },
        },
        orderBy: { invoiceDate: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.invoice.count({ where }),
    ])
    return { data, total }
  }

  async get(id: string) {
    const invoice = await this.prisma.invoice.findFirst({
      where: { id, deletedAt: null },
      include: {
        meter: {
          select: {
            id: true,
            code: true,
            sonedeNumber: true,
            place: { select: { code: true, nameFr: true, nameAr: true } },
          },
        },
        period: true,
        createdBy: { select: { id: true, firstName: true, lastName: true } },
        validatedBy: { select: { id: true, firstName: true, lastName: true } },
        lines: { orderBy: { position: 'asc' } },
        payments: { orderBy: { paymentDate: 'desc' } },
        statusHistory: {
          orderBy: { createdAt: 'desc' },
        },
      },
    })
    if (!invoice) throw new NotFoundException({ code: 'NOT_FOUND', message: 'Facture introuvable.' })

    const actorIds = Array.from(
      new Set(
        invoice.statusHistory
          .map((entry) => entry.actorId)
          .filter((value): value is string => Boolean(value)),
      ),
    )
    const actors =
      actorIds.length > 0 && this.prisma.user?.findMany
        ? await this.prisma.user.findMany({
            where: { id: { in: actorIds } },
            select: { id: true, firstName: true, lastName: true },
          })
        : []
    const actorMap = new Map(actors.map((actor) => [actor.id, actor]))

    return {
      ...invoice,
      statusHistory: invoice.statusHistory.map((entry) => ({
        ...entry,
        actor: entry.actorId ? (actorMap.get(entry.actorId) ?? null) : null,
      })),
    }
  }

  async create(input: InvoiceInput, actorId: string) {
    const meter = await this.prisma.meter.findUnique({
      where: { id: input.meterId, deletedAt: null },
      include: {
        place: {
          select: {
            categoryId: true,
            category: { select: { sanitationExempt: true, labelFr: true, labelAr: true } },
          },
        },
        sanitationStatusHistory: {
          orderBy: { effectiveFrom: 'asc' },
        },
      },
    })
    if (!meter) throw new NotFoundException({ code: 'METER_NOT_FOUND', message: 'Compteur introuvable.' })

    let lines: Array<InvoiceLineInput & { quantity: number | null }> = input.lines.map((line) => ({
      ...line,
      quantity: line.quantity ?? null,
    }))
    let sanitationNeedsManualReview = false
    let sanitationStatusForInvoice: 'applicable' | 'exempt' | 'to_verify' = 'to_verify'
    if (input.periodStart && input.periodEnd) {
      const overlappingStatuses = meter.sanitationStatusHistory.filter((entry) =>
        entry.effectiveFrom < input.periodEnd! &&
        (entry.effectiveTo === null || entry.effectiveTo > input.periodStart!),
      )
      const stableStatus = overlappingStatuses.length === 1 &&
        overlappingStatuses[0].effectiveFrom <= input.periodStart &&
        (overlappingStatuses[0].effectiveTo === null || overlappingStatuses[0].effectiveTo >= input.periodEnd)
          ? overlappingStatuses[0]
          : null
      if (stableStatus) sanitationStatusForInvoice = stableStatus.status
      sanitationNeedsManualReview = !stableStatus || stableStatus.status === 'to_verify'
    } else {
      sanitationNeedsManualReview = true
    }
    // A no-new-index invoice has no known quantity to calculate a per-m³ sanitation charge.
    if (input.readingMode === 'no_new_index') sanitationNeedsManualReview = true

    if (input.readingMode === 'estimated_index') {
      if (input.billedConsumptionM3 == null) {
        throw new BadRequestException({ code: 'ESTIMATED_QUANTITY_REQUIRED', message: 'La quantité estimée est obligatoire.' })
      }
      lines = lines.map((line) => line.type === 'water' ? { ...line, quantity: input.billedConsumptionM3 ?? null } : line)
    }
    if (input.readingMode === 'actual_index') {
      if (input.previousIndex == null || input.currentIndex == null || input.previousIndex < 0 || input.currentIndex < 0 || input.currentIndex < input.previousIndex) {
        throw new BadRequestException({ code: 'REAL_INDEX_REQUIRED', message: 'Les index réels sont obligatoires et cohérents.' })
      }
      const indexedQuantity = input.currentIndex - input.previousIndex
      if (input.billedConsumptionM3 != null && Math.abs(input.billedConsumptionM3 - indexedQuantity) > 0.001) {
        throw new BadRequestException({ code: 'BILLED_QUANTITY_MISMATCH', message: 'La quantité facturée doit correspondre à la différence entre les index réels.' })
      }
      lines = lines.map((line) => line.type === 'water' ? { ...line, quantity: indexedQuantity } : line)
    }
    if (input.periodId && input.readingMode === 'no_new_index') {
      const period = await this.prisma.billingPeriod.findUnique({
        where: { id: input.periodId },
        include: { exercise: { select: { status: true } } },
      })
      if (!period) throw new NotFoundException({ code: 'PERIOD_NOT_FOUND', message: 'Période introuvable.' })
      if (period.status !== 'open' || period.exercise.status !== 'open') {
        throw new ConflictException({ code: 'PERIOD_CLOSED', message: 'Une facture ne peut être créée que dans une période et un exercice ouverts.' })
      }
    }
    if (input.periodId && input.readingMode !== 'no_new_index') {
      const period = await this.prisma.billingPeriod.findUnique({
        where: { id: input.periodId },
        include: { exercise: { select: { status: true } } },
      })
      if (!period) throw new NotFoundException({ code: 'PERIOD_NOT_FOUND', message: 'Période introuvable.' })
      if (period.status !== 'open' || period.exercise.status !== 'open') {
        throw new ConflictException({
          code: 'PERIOD_CLOSED',
          message: 'Une facture ne peut être créée que dans une période et un exercice ouverts.',
        })
      }
      const tariff = await this.prisma.tariff.findFirst({
        where: {
          categoryId: meter.place.categoryId,
          exerciseId: period.exerciseId,
          validFrom: { lte: input.invoiceDate },
          OR: [{ validTo: null }, { validTo: { gte: input.invoiceDate } }],
        },
        orderBy: { validFrom: 'desc' },
      })
      if (!tariff) {
        throw new ConflictException({
          code: 'TARIFF_NOT_FOUND',
          message: 'Aucun tarif valide ne correspond à la catégorie et à la date de facture.',
        })
      }
      const waterLine = lines.find((line) => line.type === 'water')
      if (!waterLine) {
        throw new BadRequestException({
          code: 'WATER_LINE_REQUIRED',
          message: 'La facture doit contenir une ligne de consommation d’eau.',
        })
      }
      const quantity = waterLine.quantity == null ? null : Number(waterLine.quantity)
      const waterRate = Number(tariff.pricePerM3)
      const sanitationRate = Number(tariff.sanitationRate)
      const fixedFee = Number(tariff.fixedFee)
      const manualSanitationLine = lines.find((line) => line.type === 'sanitation')
      const sanitationLines =
        sanitationStatusForInvoice === 'applicable' && sanitationRate > 0
          ? [{
              type: 'sanitation' as const,
              labelFr: 'Assainissement',
              labelAr: 'التطهير',
              quantity: quantity ?? 0,
              unitPrice: sanitationRate,
              position: 1,
            }]
          : sanitationNeedsManualReview && manualSanitationLine
            ? [{ ...manualSanitationLine, position: 1 }]
            : []
      lines = [
        {
          type: 'water',
          labelFr: 'Eau',
          labelAr: 'الماء',
          quantity,
          unitPrice: waterRate,
          ...(quantity === null && waterLine.amount !== undefined ? { amount: waterLine.amount } : {}),
          position: 0,
        },
        ...sanitationLines,
        ...(fixedFee > 0
          ? [{
              type: 'fixed' as const,
              labelFr: 'Redevance fixe',
              labelAr: 'رسم ثابت',
              quantity: 1,
              unitPrice: fixedFee,
              position: 2,
            }]
          : []),
        ...input.lines.filter((line) => line.type === 'other'),
      ]
    }

    // Validate due date >= invoice date
    if (input.dueDate && input.dueDate < input.invoiceDate) {
      throw new BadRequestException({
        code: 'INVALID_DUE_DATE',
        message: "La date d'échéance doit être supérieure ou égale à la date de facture.",
      })
    }

    // Compute line amounts and totals
    const linesWithAmount = lines.map((line, idx) => {
      const amount = line.amount !== undefined
        ? Number(line.amount)
        : (line.quantity == null ? 0 : Number(line.quantity) * Number(line.unitPrice))
      return { ...line, amount, position: line.position ?? idx }
    })

    const waterAmount = linesWithAmount
      .filter((l) => l.type === 'water')
      .reduce((sum, l) => sum + l.amount, 0)
    const sanitationAmount = linesWithAmount
      .filter((l) => l.type === 'sanitation')
      .reduce((sum, l) => sum + l.amount, 0)
    const fixedFees = linesWithAmount
      .filter((l) => l.type === 'fixed')
      .reduce((sum, l) => sum + l.amount, 0)
    const otherFees = linesWithAmount
      .filter((l) => l.type === 'other')
      .reduce((sum, l) => sum + l.amount, 0)
    const totalAmount = waterAmount + sanitationAmount + fixedFees + otherFees
    const quantityM3 = linesWithAmount
      .filter((l) => l.type === 'water')
      .reduce((sum, l) => sum + (l.quantity == null ? 0 : Number(l.quantity)), 0)

    // Generate invoice number
    const year = input.invoiceDate.getFullYear()
    const count = await this.prisma.invoice.count({
      where: { invoiceDate: { gte: new Date(year, 0, 1), lt: new Date(year + 1, 0, 1) } },
    })
    const number = `FAC-${year}-${String(count + 1).padStart(4, '0')}`

    const invoice = await this.prisma.invoice.create({
      data: {
        number,
        meterId: input.meterId,
        periodId: input.periodId ?? null,
        invoiceDate: input.invoiceDate,
        dueDate: input.dueDate ?? null,
        previousIndex: input.readingMode === 'actual_index' ? input.previousIndex ?? null : null,
        currentIndex: input.readingMode === 'actual_index' ? input.currentIndex ?? null : null,
        quantityM3: input.readingMode === 'no_new_index' ? 0 : (input.billedConsumptionM3 ?? quantityM3),
        periodStart: input.periodStart ?? null,
        periodEnd: input.periodEnd ?? null,
        readingMode: input.readingMode ?? null,
        billedConsumptionM3: input.readingMode === 'no_new_index' ? null : (input.billedConsumptionM3 ?? quantityM3),
        actualConsumptionM3: null,
        isProvisional: input.readingMode ? input.readingMode !== 'actual_index' : null,
        waterAmount: input.waterAmount ?? waterAmount,
        sanitationAmount,
        fixedFees,
        otherFees,
        totalAmount,
        paidAmount: input.paidAmount ?? 0,
        sonedeInvoiceNumber: input.sonedeInvoiceNumber ?? null,
        notes: input.notes ?? null,
        status: sanitationNeedsManualReview ? 'to_verify' : 'draft',
        createdById: actorId,
        lines: {
          create: linesWithAmount.map((l) => ({
            type: l.type,
            labelFr: l.labelFr,
            labelAr: l.labelAr ?? null,
            quantity: l.quantity,
            unitPrice: l.unitPrice,
            amount: l.amount,
            position: l.position,
          })),
        },
      },
      include: {
        meter: { select: { id: true, code: true, sonedeNumber: true } },
        lines: { orderBy: { position: 'asc' } },
        createdBy: { select: { id: true, firstName: true, lastName: true } },
      },
    })

    await this.audit.log({
      actorId,
      action: 'invoice.created',
      entityType: 'invoice',
      entityId: invoice.id,
      after: { ...input, number, quantityM3, waterAmount, sanitationAmount, fixedFees, otherFees, totalAmount },
    })

    // SONEDE v1: sanitation controls are based on the meter's effective status,
    // never inferred from its category. Manual cases remain in to_verify.

    return invoice
  }

  async update(id: string, input: InvoiceUpdate, actorId: string) {
    const before = await this.prisma.invoice.findFirst({
      where: { id, deletedAt: null },
      include: { lines: true },
    })
    if (!before) throw new NotFoundException({ code: 'NOT_FOUND', message: 'Facture introuvable.' })

    if (before.status !== 'draft') {
      throw new ConflictException({
        code: 'INVOICE_NOT_DRAFT',
        message: 'Seule une facture en brouillon peut être modifiée.',
      })
    }

    const updateData: Prisma.InvoiceUpdateInput = {}
    if (input.dueDate !== undefined) updateData.dueDate = input.dueDate
    if (input.paidAmount !== undefined) updateData.paidAmount = input.paidAmount
    if (input.sonedeInvoiceNumber !== undefined) updateData.sonedeInvoiceNumber = input.sonedeInvoiceNumber
    if (input.notes !== undefined) updateData.notes = input.notes

    const invoice = await this.prisma.invoice.update({
      where: { id },
      data: updateData,
      include: {
        meter: { select: { id: true, code: true, sonedeNumber: true } },
        lines: { orderBy: { position: 'asc' } },
        createdBy: { select: { id: true, firstName: true, lastName: true } },
      },
    })
    await this.audit.log({
      actorId,
      action: 'invoice.updated',
      entityType: 'invoice',
      entityId: id,
      before: this.invoiceSnapshot(before),
      after: input,
    })
    return invoice
  }

  async remove(id: string, actorId: string) {
    const invoice = await this.prisma.invoice.findFirst({
      where: { id, deletedAt: null },
    })
    if (!invoice) throw new NotFoundException({ code: 'NOT_FOUND', message: 'Facture introuvable.' })
    if (invoice.status === 'validated' || invoice.status === 'paid') {
      throw new ConflictException({
        code: 'INVOICE_FINALIZED',
        message: 'Une facture validée ou payée ne peut pas être supprimée.',
      })
    }
    await this.prisma.invoice.update({
      where: { id },
      data: { deletedAt: new Date() },
    })
    await this.audit.log({
      actorId,
      action: 'invoice.deleted',
      entityType: 'invoice',
      entityId: id,
      before: this.invoiceSnapshot(invoice),
    })
  }

  async submit(id: string, actorId: string) {
    return this.changeStatus(id, { status: 'to_verify' }, actorId)
  }

  async changeStatus(id: string, input: InvoiceStatusInput, actorId: string) {
    const before = await this.prisma.invoice.findFirst({
      where: { id, deletedAt: null },
      include: { meter: true, createdBy: true },
    })
    if (!before) throw new NotFoundException({ code: 'NOT_FOUND', message: 'Facture introuvable.' })

    // Séparation des tâches : le créateur d'une facture ne peut pas la valider.
    if (input.status === 'validated' && before.createdById === actorId) {
      throw new ConflictException({
        code: 'SELF_VALIDATION_FORBIDDEN',
        message: 'Le créateur d\'une facture ne peut pas la valider lui-même.',
      })
    }

    const allowed = VALID_TRANSITIONS[before.status] ?? []
    if (!allowed.includes(input.status)) {
      throw new ConflictException({
        code: 'INVALID_TRANSITION',
        message: `Transition de ${before.status} vers ${input.status} non autorisée.`,
      })
    }

    const reason = input.reason?.trim()
    if (
      (REASON_REQUIRED_STATUSES.has(input.status) ||
        (before.status === 'to_verify' && input.status === 'draft')) &&
      !reason
    ) {
      throw new BadRequestException({
        code: 'REASON_REQUIRED',
        message: 'Un motif est obligatoire pour cette transition.',
      })
    }

    const updateData: Prisma.InvoiceUpdateInput = {
      status: input.status as any,
    }
    if (input.status === 'validated') {
      updateData.validatedBy = { connect: { id: actorId } }
      updateData.validatedAt = new Date()
    }

    const invoice = await this.prisma.invoice.update({
      where: { id },
      data: updateData,
      include: {
        meter: { select: { id: true, code: true, sonedeNumber: true } },
        createdBy: { select: { id: true, firstName: true, lastName: true } },
        validatedBy: { select: { id: true, firstName: true, lastName: true } },
      },
    })

    await this.prisma.invoiceStatusHistory.create({
      data: {
        invoiceId: id,
        oldStatus: before.status,
        newStatus: input.status as any,
        reason: reason ?? null,
        actorId,
      },
    })

    await this.audit.log({
      actorId,
      action: 'invoice.status_changed',
      entityType: 'invoice',
      entityId: id,
      before: { status: before.status },
      after: { status: input.status, reason: reason ?? null },
    })
    return invoice
  }

  async recordPayment(id: string, input: RecordPaymentInput, actorId: string) {
    const before = await this.prisma.invoice.findFirst({
      where: { id, deletedAt: null },
    })
    if (!before) throw new NotFoundException({ code: 'NOT_FOUND', message: 'Facture introuvable.' })

    if (before.status !== 'validated' && before.status !== 'partially_paid') {
      throw new ConflictException({
        code: 'INVALID_STATUS',
        message: 'Seule une facture validée ou partiellement payée peut recevoir un paiement.',
      })
    }

    const total = Number(before.totalAmount)
    const alreadyPaid = Number(before.paidAmount)
    const nextPaid = Math.round((alreadyPaid + input.amount) * 1000) / 1000
    if (nextPaid > total + 0.001) {
      throw new BadRequestException({
        code: 'OVERPAYMENT_NOT_ALLOWED',
        message: 'Le montant payé dépasse le total de la facture.',
      })
    }

    const boundedPaid = Math.min(nextPaid, total)
    const nextStatus = boundedPaid >= total - 0.001 ? 'paid' : 'partially_paid'

    const payment = await this.prisma.payment.create({
      data: {
        invoiceId: id,
        amount: input.amount,
        paymentDate: input.paymentDate,
        method: input.method,
        reference: input.reference ?? null,
        recordedBy: actorId,
      },
    })

    const updated = await this.prisma.invoice.update({
      where: { id },
      data: {
        paidAmount: boundedPaid,
        paymentDate: input.paymentDate,
        status: nextStatus,
      },
      include: {
        meter: { select: { id: true, code: true, sonedeNumber: true } },
        createdBy: { select: { id: true, firstName: true, lastName: true } },
        validatedBy: { select: { id: true, firstName: true, lastName: true } },
      },
    })

    if (before.status !== nextStatus) {
      await this.prisma.invoiceStatusHistory.create({
        data: {
          invoiceId: id,
          oldStatus: before.status,
          newStatus: nextStatus,
          reason: input.reference ? `${input.method} (${input.reference})` : input.method,
          actorId,
        },
      })
    }

    await this.audit.log({
      actorId,
      action: 'invoice.payment_recorded',
      entityType: 'invoice',
      entityId: id,
      before: { paidAmount: alreadyPaid, status: before.status },
      after: {
        paymentId: payment.id,
        amount: input.amount,
        paidAmount: boundedPaid,
        status: nextStatus,
      },
    })

    return { invoice: updated, payment }
  }

  async recalculate(id: string, actorId: string) {
    const invoice = await this.prisma.invoice.findFirst({
      where: { id, deletedAt: null },
      include: { lines: true },
    })
    if (!invoice) throw new NotFoundException({ code: 'NOT_FOUND', message: 'Facture introuvable.' })
    if (invoice.status !== 'draft') {
      throw new ConflictException({
        code: 'INVOICE_NOT_DRAFT',
        message: 'Seule une facture en brouillon peut être recalculée.',
      })
    }

    const waterAmount = invoice.lines
      .filter((l) => l.type === 'water')
      .reduce((sum, l) => sum + Number(l.amount), 0)
    const sanitationAmount = invoice.lines
      .filter((l) => l.type === 'sanitation')
      .reduce((sum, l) => sum + Number(l.amount), 0)
    const fixedFees = invoice.lines
      .filter((l) => l.type === 'fixed')
      .reduce((sum, l) => sum + Number(l.amount), 0)
    const otherFees = invoice.lines
      .filter((l) => l.type === 'other')
      .reduce((sum, l) => sum + Number(l.amount), 0)
    const totalAmount = waterAmount + sanitationAmount + fixedFees + otherFees
    const quantityM3 = invoice.lines
      .filter((l) => l.type === 'water')
      .reduce((sum, l) => sum + Number(l.quantity), 0)

    const updated = await this.prisma.invoice.update({
      where: { id },
      data: {
        quantityM3,
        waterAmount,
        sanitationAmount,
        fixedFees,
        otherFees,
        totalAmount,
      },
      include: {
        meter: { select: { id: true, code: true, sonedeNumber: true } },
        lines: { orderBy: { position: 'asc' } },
      },
    })
    await this.audit.log({
      actorId,
      action: 'invoice.recalculated',
      entityType: 'invoice',
      entityId: id,
      after: { quantityM3, waterAmount, sanitationAmount, fixedFees, otherFees, totalAmount },
    })
    return updated
  }

  async exportCsv(params: {
    meterId?: string
    periodId?: string
    status?: string
    q?: string
    locale?: 'fr' | 'ar'
  }): Promise<string> {
    const locale = params.locale === 'ar' ? 'ar' : 'fr'
    const where: Prisma.InvoiceWhereInput = {
      ...(params.meterId ? { meterId: params.meterId } : {}),
      ...(params.periodId ? { periodId: params.periodId } : {}),
      ...(params.status ? { status: params.status as any } : {}),
      ...(params.q
        ? {
            OR: [
              { number: { contains: params.q, mode: 'insensitive' } },
              { sonedeInvoiceNumber: { contains: params.q, mode: 'insensitive' } },
              { meter: { code: { contains: params.q, mode: 'insensitive' } } },
            ],
          }
        : {}),
      deletedAt: null,
    }
    const invoices = await this.prisma.invoice.findMany({
      where,
      include: {
        meter: { select: { code: true, sonedeNumber: true, place: { select: { nameFr: true, nameAr: true } } } },
        period: { select: { code: true, labelFr: true, labelAr: true } },
        createdBy: { select: { firstName: true, lastName: true } },
        validatedBy: { select: { firstName: true, lastName: true } },
      },
      orderBy: { invoiceDate: 'asc' },
    })

    const escapeCsv = (value: unknown): string => {
      if (value === null || value === undefined) return ''
      const s = String(value)
      if (s.includes(',') || s.includes('"') || s.includes('\n') || s.includes('\r')) {
        return `"${s.replace(/"/g, '""')}"`
      }
      return s
    }

    const statusLabels: Record<'fr' | 'ar', Record<string, string>> = {
      fr: {
        draft: 'Brouillon',
        to_verify: 'À vérifier',
        validated: 'Validée',
        disputed: 'Contestée',
        partially_paid: 'Partiellement payée',
        paid: 'Payée',
        cancelled: 'Annulée',
        credit_note: 'Avoir',
      },
      ar: {
        draft: 'مسودة',
        to_verify: 'قيد التحقق',
        validated: 'مصادق عليها',
        disputed: 'متنازع فيها',
        partially_paid: 'مدفوعة جزئيا',
        paid: 'مدفوعة',
        cancelled: 'ملغاة',
        credit_note: 'إشعار دائن',
      },
    }

    const headers =
      locale === 'ar'
        ? [
            'الرقم',
            'العداد',
            'رقم SONEDE',
            'الموقع',
            'الفترة',
            'تاريخ الفاتورة',
            'تاريخ الاستحقاق',
            'الكمية م³',
            'المجموع',
            'المدفوع',
            'المتبقي',
            'الحالة',
            'أنشأها',
            'صادق عليها',
          ]
        : [
            'Numéro',
            'Compteur',
            'SONEDE',
            'Lieu',
            'Période',
            'Date facture',
            'Échéance',
            'Quantité m³',
            'Total',
            'Payé',
            'Reste dû',
            'Statut',
            'Créé par',
            'Validé par',
          ]

    const rows = invoices.map((inv) => [
      inv.number,
      inv.meter.code,
      inv.meter.sonedeNumber ?? '',
      locale === 'ar'
        ? (inv.meter.place?.nameAr ?? inv.meter.place?.nameFr ?? '')
        : (inv.meter.place?.nameFr ?? inv.meter.place?.nameAr ?? ''),
      locale === 'ar'
        ? (inv.period?.labelAr ?? inv.period?.labelFr ?? '')
        : (inv.period?.labelFr ?? inv.period?.labelAr ?? ''),
      inv.invoiceDate.toISOString().slice(0, 10),
      inv.dueDate?.toISOString().slice(0, 10) ?? '',
      inv.readingMode
        ? (inv.billedConsumptionM3 == null ? '' : Number(inv.billedConsumptionM3).toFixed(3))
        : Number(inv.quantityM3).toFixed(3),
      Number(inv.totalAmount).toFixed(3),
      Number(inv.paidAmount).toFixed(3),
      (Number(inv.totalAmount) - Number(inv.paidAmount)).toFixed(3),
      statusLabels[locale][inv.status] ?? inv.status,
      `${inv.createdBy?.firstName ?? ''} ${inv.createdBy?.lastName ?? ''}`.trim(),
      `${inv.validatedBy?.firstName ?? ''} ${inv.validatedBy?.lastName ?? ''}`.trim(),
    ])

    return '\uFEFF' + [headers, ...rows].map((r) => r.map(escapeCsv).join(',')).join('\n')
  }

  private invoiceSnapshot(invoice: {
    number: string
    status: string
    totalAmount: Prisma.Decimal
    paidAmount: Prisma.Decimal
    dueDate: Date | null
  }) {
    return {
      number: invoice.number,
      status: invoice.status,
      totalAmount: invoice.totalAmount.toString(),
      paidAmount: invoice.paidAmount.toString(),
      dueDate: invoice.dueDate,
    }
  }
}
