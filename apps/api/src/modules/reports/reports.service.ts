import { Injectable, NotFoundException } from '@nestjs/common'
import { z } from 'zod'
import { Prisma } from '@prisma/client'
import { PrismaService } from '../../prisma/prisma.service'
import { AuditService } from '../audit/audit.service'
import { generateReportSchema, getReportSchema } from './reports.schemas'

type GenerateReportInput = z.infer<typeof generateReportSchema>

@Injectable()
export class ReportsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async getKpis(params: { from?: string; to?: string; locale: 'fr' | 'ar' }) {
    const where: Prisma.InvoiceWhereInput = {
      ...(params.from || params.to
        ? {
            invoiceDate: {
              ...(params.from ? { gte: new Date(params.from) } : {}),
              ...(params.to ? { lte: new Date(params.to) } : {}),
            },
          }
        : {}),
    }
    const invoices = await this.prisma.invoice.findMany({
      where,
      select: {
        quantityM3: true,
        waterAmount: true,
        sanitationAmount: true,
        fixedFees: true,
        otherFees: true,
        totalAmount: true,
        paidAmount: true,
      },
    })

    const totalAmount = invoices.reduce((sum, inv) => sum + Number(inv.totalAmount ?? 0), 0)
    const paidAmount = invoices.reduce((sum, inv) => sum + Number(inv.paidAmount ?? 0), 0)
    const outstanding = totalAmount - paidAmount

    const sanitationAgg = await this.prisma.sanitationAlert.aggregate({
      _sum: { claimedAmount: true, obtainedAmount: true, refundedAmount: true },
      _count: true,
    })

    const reconciliationAgg = await this.prisma.reconciliationFinding.aggregate({
      _count: true,
      where: params.from || params.to ? { createdAt: { gte: params.from ? new Date(params.from) : new Date(0), lte: params.to ? new Date(params.to) : new Date() } } : undefined,
    })

    const meters = await this.prisma.meter.count({})

    return {
      type: 'synthese',
      period: { from: params.from ?? null, to: params.to ?? null },
      locale: params.locale,
      invoices: { count: invoices.length, totalAmount, paidAmount, outstanding },
      meters: { total: meters },
      sanitation: {
        alerts: sanitationAgg._count ?? 0,
        claimedAmount: Number(sanitationAgg._sum.claimedAmount ?? 0),
        obtainedAmount: Number(sanitationAgg._sum.obtainedAmount ?? 0),
        refundedAmount: Number(sanitationAgg._sum.refundedAmount ?? 0),
      },
      reconciliation: { findings: reconciliationAgg._count ?? 0 },
      quantityM3: invoices.reduce((sum, inv) => sum + Number(inv.quantityM3 ?? 0), 0),
      sanitationAmount: invoices.reduce((sum, inv) => sum + Number(inv.sanitationAmount ?? 0), 0),
    }
  }

  async generate(input: GenerateReportInput, actorId: string) {
    const kpis = await this.getKpis({ from: input.periodFrom ?? undefined, to: input.periodTo ?? undefined, locale: input.locale })

    const year = new Date().getFullYear()
    const sequenceKey = { type: 'RAPPORT', year }
    let sequence = await this.prisma.documentSequence.findUnique({ where: { type_year: sequenceKey } })
    if (!sequence) {
      sequence = await this.prisma.documentSequence.create({
        data: { type: 'RAPPORT', year, prefix: 'RPT', nextNumber: 1 },
      })
    }
    const nextNumber = sequence.nextNumber
    const reference = `${sequence.prefix}-${nextNumber}`

    const document = await this.prisma.documentRegistry.create({
      data: {
        documentType: input.type,
        reference,
        entityType: 'report',
        entityId: `report-${Date.now()}`,
        locale: input.locale,
        generatedBy: actorId,
        generatedAt: new Date(),
      },
    })

    await this.audit.log({
      actorId,
      action: 'report.generated',
      entityType: 'report',
      entityId: document.id,
      after: { type: input.type, periodFrom: input.periodFrom, periodTo: input.periodTo, locale: input.locale },
    })

    return {
      id: document.id,
      reference,
      documentType: input.type,
      locale: input.locale,
      generatedAt: document.generatedAt,
      kpis,
    }
  }

  async get(id: string) {
    const report = await this.prisma.documentRegistry.findUnique({ where: { id } })
    if (!report) throw new NotFoundException({ code: 'NOT_FOUND', message: 'Rapport introuvable.' })
    return report
  }
}
