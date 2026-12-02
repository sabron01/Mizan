import { Injectable } from '@nestjs/common'
import { PrismaService } from '../../prisma/prisma.service'

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async kpis() {
    const [metersByStatus, invoiceAgg, pendingValidation, sanitationByStatus, openFindings] =
      await Promise.all([
        this.prisma.meter.groupBy({
          by: ['status'],
          where: { deletedAt: null },
          _count: { _all: true },
        }),
        this.prisma.invoice.aggregate({
          where: { deletedAt: null },
          _sum: { totalAmount: true, paidAmount: true, sanitationAmount: true, quantityM3: true },
          _count: { _all: true },
        }),
        this.prisma.invoice.count({ where: { deletedAt: null, status: 'to_verify' } }),
        this.prisma.sanitationAlert.groupBy({
          by: ['status'],
          _count: { _all: true },
          _sum: { amount: true },
        }),
        this.prisma.reconciliationFinding.count({
          where: { status: { in: ['pending', 'validated'] } },
        }),
      ])

    const meters = { total: 0, active: 0, stopped: 0, cancelled: 0 }
    for (const group of metersByStatus) {
      const count = group._count._all
      meters.total += count
      meters[group.status] = count
    }

    const totalAmount = Number(invoiceAgg._sum.totalAmount ?? 0)
    const paidAmount = Number(invoiceAgg._sum.paidAmount ?? 0)
    const sanitationAmount = Number(invoiceAgg._sum.sanitationAmount ?? 0)
    const quantityM3 = Number(invoiceAgg._sum.quantityM3 ?? 0)

    const sanitation = { alerts: 0, toReview: 0, disputed: 0, refunded: 0, amount: 0 }
    for (const group of sanitationByStatus) {
      const count = group._count._all
      sanitation.alerts += count
      if (group.status === 'to_review' || group.status === 'disputed') {
        // Montant encore à récupérer : les dossiers remboursés ou rejetés sont exclus.
        sanitation.amount += Number(group._sum.amount ?? 0)
      }
      if (group.status === 'to_review') sanitation.toReview = count
      if (group.status === 'disputed') sanitation.disputed = count
      if (group.status === 'refunded') sanitation.refunded = count
    }

    const recoveryRate = totalAmount > 0 ? Math.round((paidAmount / totalAmount) * 1000) / 10 : 0

    return {
      meters,
      invoices: {
        count: invoiceAgg._count._all,
        totalAmount,
        paidAmount,
        outstanding: Math.round((totalAmount - paidAmount) * 1000) / 1000,
        pendingValidation,
        recoveryRate,
      },
      sanitation,
      reconciliation: { openFindings },
      quantityM3,
      sanitationAmount,
    }
  }

  async series(year: number) {
    const from = new Date(Date.UTC(year, 0, 1))
    const to = new Date(Date.UTC(year + 1, 0, 1))

    const rows = await this.prisma.$queryRaw<
      Array<{ month: string; total: string; count: bigint }>
    >`
      SELECT to_char(invoice_date, 'YYYY-MM') AS month,
             COALESCE(SUM(total_amount), 0)::text AS total,
             COUNT(*) AS count
      FROM invoices
      WHERE deleted_at IS NULL
        AND invoice_date >= ${from}
        AND invoice_date < ${to}
      GROUP BY 1
      ORDER BY 1
    `

    return rows.map((row) => ({
      month: row.month,
      total: Number(row.total),
      count: Number(row.count),
    }))
  }

  async pendingValidations() {
    return this.prisma.invoice.findMany({
      where: { deletedAt: null, status: 'to_verify' },
      orderBy: { createdAt: 'desc' },
      take: 6,
      include: {
        meter: { include: { place: true } },
        createdBy: { select: { firstName: true, lastName: true } },
      },
    })
  }

  async recentInvoices() {
    return this.prisma.invoice.findMany({
      where: { deletedAt: null, status: { in: ['validated', 'partially_paid', 'paid', 'disputed'] } },
      orderBy: { invoiceDate: 'desc' },
      take: 8,
      include: { meter: { include: { place: true } } },
    })
  }
}
