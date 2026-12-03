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
  reconciliationFindingSchema,
  updateReconciliationFindingSchema,
  reconciliationThresholdSchema,
  regularizeFindingSchema,
  claimFindingSchema,
} from './reconciliation.schemas'

type ReconciliationFindingInput = z.infer<typeof reconciliationFindingSchema>
type ReconciliationFindingUpdate = z.infer<typeof updateReconciliationFindingSchema>

const DEFAULT_MATERIALITY_THRESHOLD_M3 = 1

@Injectable()
export class ReconciliationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  // ---------- Findings (E8.1, E8.3, E8.4) ----------

  async listFindings(params: {
    meterId?: string
    periodId?: string
    status?: string
    q?: string
    page?: number
    pageSize?: number
  }) {
    const where: Prisma.ReconciliationFindingWhereInput = {
      ...(params.meterId ? { meterId: params.meterId } : {}),
      ...(params.periodId ? { periodId: params.periodId } : {}),
      ...(params.status ? { status: params.status as any } : {}),
      ...(params.q
        ? {
            OR: [
              { meter: { code: { contains: params.q, mode: 'insensitive' } } },
              { notes: { contains: params.q, mode: 'insensitive' } },
              { resolutionRef: { contains: params.q, mode: 'insensitive' } },
            ],
          }
        : {}),
    }
    const page = params.page ?? 1
    const pageSize = params.pageSize ?? 20
    const [data, total] = await this.prisma.$transaction([
      (this.prisma.reconciliationFinding.findMany as any)({
        where,
        include: {
          meter: { select: { id: true, code: true, sonedeNumber: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.reconciliationFinding.count({ where }),
    ])
    return { data, total }
  }

  async getFinding(id: string) {
    const finding = await (this.prisma.reconciliationFinding.findFirst as any)({
      where: { id },
      include: {
        meter: true,
      },
    })
    if (!finding) throw new NotFoundException({ code: 'NOT_FOUND', message: 'Écart introuvable.' })
    return finding
  }

  async createFinding(input: ReconciliationFindingInput, actorId: string) {
    const meter = await this.prisma.meter.findUnique({
      where: { id: input.meterId },
    })
    if (!meter) throw new NotFoundException({ code: 'METER_NOT_FOUND', message: 'Compteur introuvable.' })

    const quantityGap = Number(input.actualQuantity) - Number(input.billedQuantity)
    const amountGap = quantityGap * Number(input.unitPrice)

    // Classification automatique (E8.3)
    const status = this.classifyGap(quantityGap)

    const finding = await (this.prisma.reconciliationFinding.create as any)({
      data: {
        meterId: input.meterId,
        periodId: input.periodId ?? null,
        readingId: input.readingId ?? null,
        billedQuantity: new Prisma.Decimal(String(input.billedQuantity)),
        actualQuantity: new Prisma.Decimal(String(input.actualQuantity)),
        quantityGap: new Prisma.Decimal(String(quantityGap)),
        unitPrice: new Prisma.Decimal(String(input.unitPrice)),
        amountGap: new Prisma.Decimal(String(amountGap)),
        status,
        resolutionType: input.resolutionType ?? null,
        resolutionRef: input.resolutionRef ?? null,
        notes: input.notes ?? null,
      },
      include: {
        meter: { select: { id: true, code: true, sonedeNumber: true } },
      },
    })
    await this.audit.log({
      actorId,
      action: 'reconciliation_finding.created',
      entityType: 'reconciliation_finding',
      entityId: finding.id,
      after: { ...input, quantityGap, amountGap, status },
    })
    return finding
  }

  async updateFinding(id: string, input: ReconciliationFindingUpdate, actorId: string) {
    const before = await this.getFinding(id)
    const finding = await (this.prisma.reconciliationFinding.update as any)({
      where: { id },
      data: {
        ...(input.status !== undefined ? { status: input.status as any } : {}),
        ...(input.resolutionType !== undefined ? { resolutionType: input.resolutionType } : {}),
        ...(input.resolutionRef !== undefined ? { resolutionRef: input.resolutionRef } : {}),
        ...(input.notes !== undefined ? { notes: input.notes } : {}),
        ...(input.status === 'validated'
          ? { validatedById: actorId, validatedAt: new Date() }
          : {}),
      },
      include: {
        meter: { select: { id: true, code: true, sonedeNumber: true } },
      },
    })
    await this.audit.log({
      actorId,
      action: 'reconciliation_finding.updated',
      entityType: 'reconciliation_finding',
      entityId: id,
      before: this.findingSnapshot(before),
      after: input,
    })
    return finding
  }

  async deleteFinding(id: string, actorId: string) {
    const finding = await this.getFinding(id)
    await this.prisma.reconciliationFinding.delete({ where: { id } })
    await this.audit.log({
      actorId,
      action: 'reconciliation_finding.deleted',
      entityType: 'reconciliation_finding',
      entityId: id,
      before: this.findingSnapshot(finding),
    })
  }

  // ---------- Materiality threshold (E8.2) ----------

  async getMaterialityThreshold() {
    return { materialityThresholdM3: DEFAULT_MATERIALITY_THRESHOLD_M3 }
  }

  async setMaterialityThreshold(input: z.infer<typeof reconciliationThresholdSchema>, actorId: string) {
    await this.audit.log({
      actorId,
      action: 'reconciliation_threshold.updated',
      entityType: 'reconciliation_threshold',
      entityId: 'global',
      after: input,
    })
    return { materialityThresholdM3: input.materialityThresholdM3 }
  }

  // ---------- Regularize (E8.5) ----------

  async regularizeFinding(id: string, input: z.infer<typeof regularizeFindingSchema>, actorId: string) {
    const finding = await this.getFinding(id)
    if (finding.status !== 'pending' && finding.status !== 'validated') {
      throw new ConflictException({
        code: 'FINDING_NOT_OPEN',
        message: 'Seul un écart en attente ou validé peut être régularisé.',
      })
    }
    const invoice = await this.prisma.invoice.findUnique({
      where: { id: input.invoiceId },
    })
    if (!invoice) throw new NotFoundException({ code: 'INVOICE_NOT_FOUND', message: 'Facture introuvable.' })

    const updated = await (this.prisma.reconciliationFinding.update as any)({
      where: { id },
      data: {
        status: 'regularized',
        resolutionType: 'regularization_invoice',
        resolutionRef: input.invoiceId,
        notes: input.reason,
      },
      include: {
        meter: { select: { id: true, code: true } },
      },
    })
    await this.audit.log({
      actorId,
      action: 'reconciliation_finding.regularized',
      entityType: 'reconciliation_finding',
      entityId: id,
      before: { status: finding.status },
      after: { status: 'regularized', invoiceId: input.invoiceId, reason: input.reason },
    })
    return updated
  }

  // ---------- Claim (E8.6) ----------

  async claimFinding(id: string, input: z.infer<typeof claimFindingSchema>, actorId: string) {
    const finding = await this.getFinding(id)
    if (finding.status !== 'pending' && finding.status !== 'validated') {
      throw new ConflictException({
        code: 'FINDING_NOT_OPEN',
        message: 'Seul un écart en attente ou validé peut être réclamé.',
      })
    }
    const updated = await (this.prisma.reconciliationFinding.update as any)({
      where: { id },
      data: {
        status: 'claimed',
        resolutionType: 'customer_claim',
        resolutionRef: null,
        notes: input.reason,
      },
      include: {
        meter: { select: { id: true, code: true } },
      },
    })
    await this.audit.log({
      actorId,
      action: 'reconciliation_finding.claimed',
      entityType: 'reconciliation_finding',
      entityId: id,
      before: { status: finding.status },
      after: { status: 'claimed', reason: input.reason },
    })
    return updated
  }

  // ---------- Compute gaps from readings/invoices (E8.1 helper) ----------

  async computeMeterGaps(meterId: string, periodId?: string) {
    const meter = await this.prisma.meter.findUnique({
      where: { id: meterId },
    })
    if (!meter) throw new NotFoundException({ code: 'METER_NOT_FOUND', message: 'Compteur introuvable.' })

    const [readings, invoices] = await Promise.all([
      this.prisma.reading.findMany({
        where: { meterId, deletedAt: null, ...(periodId ? { periodId } : {}) },
        orderBy: { readingDate: 'asc' },
      }),
      this.prisma.invoice.findMany({
        where: { meterId, deletedAt: null, ...(periodId ? { periodId } : {}) },
      }),
    ])

    const actualQuantity = readings.reduce((sum, r) => sum + Number(r.quantity ?? 0), 0)
    const billedQuantity = invoices.reduce((sum, inv) => sum + Number(inv.quantityM3), 0)
    const quantityGap = actualQuantity - billedQuantity

    // Prix moyen pondéré sur les factures
    const totalAmount = invoices.reduce((sum, inv) => sum + Number(inv.totalAmount), 0)
    const unitPrice = billedQuantity > 0 ? totalAmount / billedQuantity : 0
    const amountGap = quantityGap * unitPrice

    return {
      meterId,
      periodId,
      billedQuantity,
      actualQuantity,
      quantityGap,
      unitPrice,
      amountGap,
      status: this.classifyGap(quantityGap),
      readingsCount: readings.length,
      invoicesCount: invoices.length,
    }
  }

  private classifyGap(quantityGap: number): string {
    return 'pending'
  }

  private findingSnapshot(finding: any) {
    return {
      billedQuantity: finding.billedQuantity?.toString() ?? '0',
      actualQuantity: finding.actualQuantity?.toString() ?? '0',
      quantityGap: finding.quantityGap,
      unitPrice: finding.unitPrice?.toString() ?? '0',
      amountGap: finding.amountGap,
      status: finding.status,
      resolutionType: finding.resolutionType,
      resolutionRef: finding.resolutionRef,
      notes: finding.notes,
    }
  }
}

