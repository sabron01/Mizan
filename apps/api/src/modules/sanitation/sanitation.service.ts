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
  sanitationAlertSchema,
  updateSanitationAlertSchema,
  sanitationRuleSchema,
  updateSanitationRuleSchema,
  meterSanitationStatusSchema,
} from './sanitation.schemas'

type SanitationAlertInput = z.infer<typeof sanitationAlertSchema>
type SanitationAlertUpdate = z.infer<typeof updateSanitationAlertSchema>
type SanitationRuleInput = z.infer<typeof sanitationRuleSchema>
type SanitationRuleUpdate = z.infer<typeof updateSanitationRuleSchema>

@Injectable()
export class SanitationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  // ---------- Rules (E7.1) ----------

  async listRules(params: { q?: string; isActive?: boolean; page?: number; pageSize?: number }) {
    const where: Prisma.SanitationRuleWhereInput = {
      ...(params.isActive !== undefined ? { isActive: params.isActive } : {}),
      ...(params.q
        ? {
            OR: [
              { code: { contains: params.q, mode: 'insensitive' } },
              { labelFr: { contains: params.q, mode: 'insensitive' } },
              { labelAr: { contains: params.q, mode: 'insensitive' } },
            ],
          }
        : {}),
    }
    const page = params.page ?? 1
    const pageSize = params.pageSize ?? 20
    const [data, total] = await this.prisma.$transaction([
      (this.prisma.sanitationRule.findMany as any)({
        where,
        orderBy: { code: 'asc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.sanitationRule.count({ where }),
    ])
    return { data, total }
  }

  async getRule(id: string) {
    const rule = await this.prisma.sanitationRule.findUnique({ where: { id } })
    if (!rule) throw new NotFoundException({ code: 'NOT_FOUND', message: 'Règle introuvable.' })
    return rule
  }

  async createRule(input: SanitationRuleInput, actorId: string) {
    const rule = await this.prisma.sanitationRule.create({ data: input })
    await this.audit.log({
      actorId,
      action: 'sanitation_rule.created',
      entityType: 'sanitation_rule',
      entityId: rule.id,
      after: input,
    })
    return rule
  }

  async updateRule(id: string, input: SanitationRuleUpdate, actorId: string) {
    const before = await this.getRule(id)
    const rule = await this.prisma.sanitationRule.update({
      where: { id },
      data: input,
    })
    await this.audit.log({
      actorId,
      action: 'sanitation_rule.updated',
      entityType: 'sanitation_rule',
      entityId: id,
      before: this.ruleSnapshot(before),
      after: input,
    })
    return rule
  }

  async deleteRule(id: string, actorId: string) {
    const rule = await this.getRule(id)
    await this.prisma.sanitationRule.delete({ where: { id } })
    await this.audit.log({
      actorId,
      action: 'sanitation_rule.deleted',
      entityType: 'sanitation_rule',
      entityId: id,
      before: this.ruleSnapshot(rule),
    })
  }

  // ---------- Alerts (E7.2, E7.3, E7.4) ----------

  async listAlerts(params: {
    meterId?: string
    invoiceId?: string
    status?: string
    assigneeId?: string
    q?: string
    page?: number
    pageSize?: number
  }) {
    const where: Prisma.SanitationAlertWhereInput = {
      ...(params.meterId ? { meterId: params.meterId } : {}),
      ...(params.invoiceId ? { invoiceId: params.invoiceId } : {}),
      ...(params.status ? { status: params.status as any } : {}),
      ...(params.assigneeId ? { assigneeId: params.assigneeId } : {}),
      ...(params.q
        ? {
            OR: [
              { reasonFr: { contains: params.q, mode: 'insensitive' } },
              { reasonAr: { contains: params.q, mode: 'insensitive' } },
              { invoice: { number: { contains: params.q, mode: 'insensitive' } } },
              { meter: { code: { contains: params.q, mode: 'insensitive' } } },
            ],
          }
        : {}),
    }
    const page = params.page ?? 1
    const pageSize = params.pageSize ?? 20
    const [data, total] = await this.prisma.$transaction([
      (this.prisma.sanitationAlert.findMany as any)({
        where,
        include: {
          invoice: { select: { id: true, number: true, status: true } },
          meter: { select: { id: true, code: true, sonedeNumber: true } },
          rule: { select: { id: true, code: true, labelFr: true, labelAr: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.sanitationAlert.count({ where }),
    ])
    return { data, total }
  }

  async getAlert(id: string) {
    const alert = await (this.prisma.sanitationAlert.findFirst as any)({
      where: { id },
      include: {
        invoice: true,
        meter: true,
        rule: true,
      },
    })
    if (!alert) throw new NotFoundException({ code: 'NOT_FOUND', message: 'Alerte introuvable.' })
    return alert
  }

  async createAlert(input: SanitationAlertInput, actorId: string) {
    const invoice = await this.prisma.invoice.findUnique({
      where: { id: input.invoiceId },
    })
    if (!invoice) throw new NotFoundException({ code: 'INVOICE_NOT_FOUND', message: 'Facture introuvable.' })

    const meter = await this.prisma.meter.findUnique({
      where: { id: input.meterId },
    })
    if (!meter) throw new NotFoundException({ code: 'METER_NOT_FOUND', message: 'Compteur introuvable.' })

    const alert = await (this.prisma.sanitationAlert.create as any)({
      data: {
        invoiceId: input.invoiceId,
        meterId: input.meterId,
        ruleId: input.ruleId ?? null,
        reasonFr: input.reasonFr,
        reasonAr: input.reasonAr ?? null,
        amount: input.amount,
        assigneeId: input.assigneeId ?? null,
        notes: input.notes ?? null,
      },
      include: {
        invoice: { select: { id: true, number: true, status: true } },
        meter: { select: { id: true, code: true, sonedeNumber: true } },
        rule: { select: { id: true, code: true, labelFr: true, labelAr: true } },
      },
    })
    await this.audit.log({
      actorId,
      action: 'sanitation_alert.created',
      entityType: 'sanitation_alert',
      entityId: alert.id,
      after: input,
    })
    return alert
  }

  async updateAlert(id: string, input: SanitationAlertUpdate, actorId: string) {
    const before = await this.getAlert(id)
    if (input.status === 'refunded' && (input.refundedAmount ?? null) === null) {
      throw new BadRequestException({
        code: 'REFUND_AMOUNT_REQUIRED',
        message: 'Le montant remboursé est obligatoire pour clôturer avec remboursement.',
      })
    }

    const alert = await (this.prisma.sanitationAlert.update as any)({
      where: { id },
      data: {
        ...(input.status !== undefined ? { status: input.status as any } : {}),
        ...(input.assigneeId !== undefined ? { assigneeId: input.assigneeId } : {}),
        ...(input.claimedAmount !== undefined ? { claimedAmount: input.claimedAmount } : {}),
        ...(input.obtainedAmount !== undefined ? { obtainedAmount: input.obtainedAmount } : {}),
        ...(input.refundedAmount !== undefined ? { refundedAmount: input.refundedAmount } : {}),
        ...(input.notes !== undefined ? { notes: input.notes } : {}),
        ...(input.status === 'refunded' || input.status === 'rejected'
          ? { closedAt: new Date() }
          : {}),
      },
      include: {
        invoice: { select: { id: true, number: true, status: true } },
        meter: { select: { id: true, code: true, sonedeNumber: true } },
        rule: { select: { id: true, code: true, labelFr: true, labelAr: true } },
      },
    })
    await this.audit.log({
      actorId,
      action: 'sanitation_alert.updated',
      entityType: 'sanitation_alert',
      entityId: id,
      before: this.alertSnapshot(before),
      after: input,
    })
    return alert
  }

  async deleteAlert(id: string, actorId: string) {
    const alert = await this.getAlert(id)
    await this.prisma.sanitationAlert.delete({ where: { id } })
    await this.audit.log({
      actorId,
      action: 'sanitation_alert.deleted',
      entityType: 'sanitation_alert',
      entityId: id,
      before: this.alertSnapshot(alert),
    })
  }

  // ---------- Totals (E7.4) ----------

  async getAlertTotals(params: { meterId?: string; status?: string }) {
    const where: Prisma.SanitationAlertWhereInput = {
      ...(params.meterId ? { meterId: params.meterId } : {}),
      ...(params.status ? { status: params.status as any } : {}),
    }
    const [claimed, obtained, refunded, count] = await Promise.all([
      this.prisma.sanitationAlert.aggregate({
        where,
        _sum: { claimedAmount: true },
      }),
      this.prisma.sanitationAlert.aggregate({
        where,
        _sum: { obtainedAmount: true },
      }),
      this.prisma.sanitationAlert.aggregate({
        where,
        _sum: { refundedAmount: true },
      }),
      this.prisma.sanitationAlert.count({ where }),
    ])
    return {
      count,
      claimedAmount: Number(claimed._sum.claimedAmount ?? 0),
      obtainedAmount: Number(obtained._sum.obtainedAmount ?? 0),
      refundedAmount: Number(refunded._sum.refundedAmount ?? 0),
      pendingAmount:
        Number(claimed._sum.claimedAmount ?? 0) -
        Number(refunded._sum.refundedAmount ?? 0),
    }
  }

  // ---------- Meter status history (SONEDE sanitation v1) ----------

  async listMeterStatuses(meterId: string) {
    const meter = await this.prisma.meter.findUnique({
      where: { id: meterId, deletedAt: null },
      select: { id: true, code: true, sonedeNumber: true },
    })
    if (!meter) throw new NotFoundException({ code: 'METER_NOT_FOUND', message: 'Compteur introuvable.' })

    const history = await this.prisma.meterSanitationStatusHistory.findMany({
      where: { meterId },
      include: { createdBy: { select: { id: true, firstName: true, lastName: true } } },
      orderBy: [{ effectiveFrom: 'desc' }, { createdAt: 'desc' }],
    })
    const now = new Date()
    const current = history.find((entry) =>
      entry.effectiveFrom <= now && (entry.effectiveTo === null || entry.effectiveTo > now),
    )
    return {
      meter,
      currentStatus: current?.status ?? 'to_verify',
      history,
    }
  }

  async createMeterStatus(meterId: string, input: z.infer<typeof meterSanitationStatusSchema>, actorId: string) {
    const meter = await this.prisma.meter.findUnique({
      where: { id: meterId, deletedAt: null },
      select: { id: true },
    })
    if (!meter) throw new NotFoundException({ code: 'METER_NOT_FOUND', message: 'Compteur introuvable.' })

    const created = await this.prisma.$transaction(async (tx) => {
      const latest = await tx.meterSanitationStatusHistory.findFirst({
        where: { meterId },
        orderBy: [{ effectiveFrom: 'desc' }, { createdAt: 'desc' }],
      })
      if (latest && input.effectiveFrom <= latest.effectiveFrom) {
        throw new ConflictException({
          code: 'SANITATION_STATUS_DATE_CONFLICT',
          message: "La date d'effet doit être postérieure à la dernière date d'effet enregistrée.",
        })
      }
      if (latest?.effectiveTo && input.effectiveFrom < latest.effectiveTo) {
        throw new ConflictException({
          code: 'SANITATION_STATUS_OVERLAP',
          message: "La nouvelle période chevauche une période d'assainissement déjà enregistrée.",
        })
      }

      if (latest?.effectiveTo === null) {
        await tx.meterSanitationStatusHistory.update({
          where: { id: latest.id },
          data: { effectiveTo: input.effectiveFrom },
        })
      }

      return tx.meterSanitationStatusHistory.create({
        data: {
          meterId,
          status: input.status,
          effectiveFrom: input.effectiveFrom,
          effectiveTo: null,
          reason: input.reason ?? null,
          createdById: actorId,
        },
        include: { createdBy: { select: { id: true, firstName: true, lastName: true } } },
      })
    })

    await this.audit.log({
      actorId,
      action: 'sanitation_meter_status.created',
      entityType: 'meter_sanitation_status',
      entityId: created.id,
      after: {
        meterId,
        status: created.status,
        effectiveFrom: created.effectiveFrom.toISOString(),
        reason: created.reason,
      },
    })
    return created
  }

  // Returns invoice controls only; it does not recalculate or alter billed amounts.
  async listInvoiceChecks(params: {
    meterId?: string
    from?: Date
    to?: Date
    page?: number
    pageSize?: number
  }) {
    const page = params.page ?? 1
    const pageSize = params.pageSize ?? 20
    const where: Prisma.InvoiceWhereInput = {
      deletedAt: null,
      ...(params.meterId ? { meterId: params.meterId } : {}),
      ...(params.from || params.to
        ? {
            periodEnd: {
              ...(params.from ? { gte: params.from } : {}),
              ...(params.to ? { lte: params.to } : {}),
            },
          }
        : {}),
      periodStart: { not: null },
      periodEnd: { not: null },
    }

    const [invoices, total] = await this.prisma.$transaction([
      this.prisma.invoice.findMany({
        where,
        include: {
          meter: {
            select: {
              id: true,
              code: true,
              sonedeNumber: true,
              sanitationStatusHistory: {
                orderBy: { effectiveFrom: 'asc' },
              },
            },
          },
          lines: { where: { type: 'sanitation' }, select: { amount: true } },
        },
        orderBy: [{ periodEnd: 'desc' }, { invoiceDate: 'desc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.invoice.count({ where }),
    ])

    const data = invoices.map((invoice) => {
      const start = invoice.periodStart
      const end = invoice.periodEnd
      const sanitationLineAmount = invoice.lines.reduce(
        (sum, line) => sum + Number(line.amount),
        0,
      )
      const chargedAmount = Math.max(Number(invoice.sanitationAmount), sanitationLineAmount)
      const hasSanitationCharge = chargedAmount > 0
      const overlapping = start && end
        ? invoice.meter.sanitationStatusHistory.filter((entry) =>
            entry.effectiveFrom < end && (entry.effectiveTo === null || entry.effectiveTo > start),
          )
        : []
      const stableEntry = overlapping.length === 1 &&
        overlapping[0].effectiveFrom <= start! &&
        (overlapping[0].effectiveTo === null || overlapping[0].effectiveTo >= end!)
          ? overlapping[0]
          : null

      let controlStatus: 'compliant' | 'missing_charge' | 'unjustified_charge' | 'manual_review'
      let expectedStatus: string
      let reason: string

      if (!start || !end || !stableEntry) {
        expectedStatus = overlapping.length === 0 ? 'to_verify' : 'status_change_during_period'
        controlStatus = 'manual_review'
        reason = overlapping.length === 0
          ? "Aucun statut d'assainissement qualifié ne couvre toute la période."
          : "Le statut d'assainissement change pendant la période facturée."
      } else {
        expectedStatus = stableEntry.status
        if (stableEntry.status === 'to_verify') {
          controlStatus = 'manual_review'
          reason = "Le statut d'assainissement est à vérifier."
        } else if (stableEntry.status === 'applicable' && !hasSanitationCharge) {
          controlStatus = 'missing_charge'
          reason = "Compteur assujetti : frais d'assainissement absents."
        } else if (stableEntry.status === 'exempt' && hasSanitationCharge) {
          controlStatus = 'unjustified_charge'
          reason = "Compteur exempté : frais d'assainissement présents."
        } else {
          controlStatus = 'compliant'
          reason = "Présence des frais conforme au statut du compteur."
        }
      }

      return {
        invoice: {
          id: invoice.id,
          number: invoice.number,
          invoiceDate: invoice.invoiceDate,
          periodStart: start,
          periodEnd: end,
          sanitationAmount: invoice.sanitationAmount,
        },
        meter: invoice.meter,
        expectedStatus,
        hasSanitationCharge,
        chargedAmount,
        controlStatus,
        reason,
      }
    })

    return { data, total, page, pageSize }
  }

  private ruleSnapshot(rule: {
    code: string
    labelFr: string
    labelAr: string | null
    type: string
    value: string
    isActive: boolean
  }) {
    return {
      code: rule.code,
      labelFr: rule.labelFr,
      labelAr: rule.labelAr,
      type: rule.type,
      value: rule.value,
      isActive: rule.isActive,
    }
  }

  private alertSnapshot(alert: any) {
    return {
      invoiceId: alert.invoiceId,
      meterId: alert.meterId,
      ruleId: alert.ruleId,
      reasonFr: alert.reasonFr,
      reasonAr: alert.reasonAr,
      amount: alert.amount?.toString() ?? '0',
      status: alert.status,
      assigneeId: alert.assigneeId,
      claimedAmount: alert.claimedAmount?.toString() ?? null,
      obtainedAmount: alert.obtainedAmount?.toString() ?? null,
      refundedAmount: alert.refundedAmount?.toString() ?? null,
      notes: alert.notes,
    }
  }
}
