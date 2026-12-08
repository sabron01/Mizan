import { Injectable } from '@nestjs/common'
import { Prisma } from '@prisma/client'
import { PrismaService } from '../../prisma/prisma.service'

export interface DashboardFilter {
  year?: number
  categoryId?: string
}

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async kpis(filter: DashboardFilter = {}) {
    const currentYear = filter.year ?? new Date().getFullYear()
    const previousYear = currentYear - 1
    const currentFrom = new Date(Date.UTC(currentYear, 0, 1))
    const currentTo = new Date(Date.UTC(currentYear + 1, 0, 1))
    const previousFrom = new Date(Date.UTC(previousYear, 0, 1))

    const meterFilter: Prisma.MeterWhereInput = {
      deletedAt: null,
      ...(filter.categoryId ? { place: { categoryId: filter.categoryId } } : {}),
    }

    const baseInvoiceWhere: Prisma.InvoiceWhereInput = {
      deletedAt: null,
      ...(filter.categoryId ? { meter: { place: { categoryId: filter.categoryId } } } : {}),
    }

    const currentInvoiceWhere: Prisma.InvoiceWhereInput = {
      ...baseInvoiceWhere,
      ...(filter.year ? { invoiceDate: { gte: currentFrom, lt: currentTo } } : {}),
    }

    const previousInvoiceWhere: Prisma.InvoiceWhereInput = {
      ...baseInvoiceWhere,
      invoiceDate: { gte: previousFrom, lt: currentFrom },
    }

    const comparisonCurrentWhere: Prisma.InvoiceWhereInput = {
      ...baseInvoiceWhere,
      invoiceDate: { gte: currentFrom, lt: currentTo },
    }

    const [
      metersByStatus,
      invoiceAgg,
      pendingValidation,
      sanitationByStatus,
      openFindings,
      currentYearAgg,
      previousYearAgg,
    ] = await Promise.all([
      this.prisma.meter.groupBy({
        by: ['status'],
        where: meterFilter,
        _count: { _all: true },
      }),
      this.prisma.invoice.aggregate({
        where: currentInvoiceWhere,
        _sum: { totalAmount: true, paidAmount: true, sanitationAmount: true, quantityM3: true },
        _count: { _all: true },
      }),
      this.prisma.invoice.count({
        where: { ...currentInvoiceWhere, status: 'to_verify' },
      }),
      this.prisma.sanitationAlert.groupBy({
        by: ['status'],
        where: {
          ...(filter.categoryId ? { meter: { place: { categoryId: filter.categoryId } } } : {}),
          ...(filter.year
            ? {
                invoice: {
                  is: {
                    invoiceDate: { gte: currentFrom, lt: currentTo },
                  },
                },
              }
            : {}),
        },
        _count: { _all: true },
        _sum: { amount: true, refundedAmount: true },
      }),
      this.prisma.reconciliationFinding.count({
        where: {
          status: { in: ['pending', 'validated'] },
          ...(filter.categoryId ? { meter: { place: { categoryId: filter.categoryId } } } : {}),
        },
      }),
      this.prisma.invoice.aggregate({
        where: comparisonCurrentWhere,
        _sum: { totalAmount: true },
      }),
      this.prisma.invoice.aggregate({
        where: previousInvoiceWhere,
        _sum: { totalAmount: true },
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

    const sanitation = { alerts: 0, toReview: 0, disputed: 0, refunded: 0, amount: 0, savings: 0 }
    for (const group of sanitationByStatus) {
      const count = group._count._all
      sanitation.alerts += count
      if (group.status === 'to_review' || group.status === 'disputed') {
        sanitation.amount += Number(group._sum.amount ?? 0)
      }
      if (group.status === 'to_review') sanitation.toReview = count
      if (group.status === 'disputed') sanitation.disputed = count
      if (group.status === 'refunded') {
        sanitation.refunded = count
        sanitation.savings += Number(group._sum.refundedAmount ?? 0)
      }
    }

    const recoveryRate = totalAmount > 0 ? Math.round((paidAmount / totalAmount) * 1000) / 10 : 0

    const currentYearTotal = Number(currentYearAgg._sum.totalAmount ?? 0)
    const previousYearTotal = Number(previousYearAgg._sum.totalAmount ?? 0)
    const deltaAmount = Math.round((currentYearTotal - previousYearTotal) * 1000) / 1000
    const deltaPercent =
      previousYearTotal > 0
        ? Math.round(((currentYearTotal - previousYearTotal) / previousYearTotal) * 1000) / 10
        : null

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
      comparison: {
        year: currentYear,
        previousYear,
        currentTotal: currentYearTotal,
        previousTotal: previousYearTotal,
        deltaAmount,
        deltaPercent,
      },
    }
  }

  async series(year: number, categoryId?: string) {
    const from = new Date(Date.UTC(year, 0, 1))
    const to = new Date(Date.UTC(year + 1, 0, 1))

    const rows = categoryId
      ? await this.prisma.$queryRaw<Array<{ month: string; total: string; count: bigint }>>`
          SELECT to_char(i.invoice_date, 'YYYY-MM') AS month,
                 COALESCE(SUM(i.total_amount), 0)::text AS total,
                 COUNT(*) AS count
          FROM invoices i
          INNER JOIN meters m ON m.id = i.meter_id
          INNER JOIN places p ON p.id = m.place_id
          WHERE i.deleted_at IS NULL
            AND i.invoice_date >= ${from}
            AND i.invoice_date < ${to}
            AND p.category_id = ${categoryId}
          GROUP BY 1
          ORDER BY 1
        `
      : await this.prisma.$queryRaw<Array<{ month: string; total: string; count: bigint }>>`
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

  async exportCsv(params: { year: number; categoryId?: string; locale?: 'fr' | 'ar' }): Promise<string> {
    const locale = params.locale === 'ar' ? 'ar' : 'fr'
    const [kpis, series] = await Promise.all([
      this.kpis({ year: params.year, categoryId: params.categoryId }),
      this.series(params.year, params.categoryId),
    ])

    const headers =
      locale === 'ar'
        ? ['المؤشر', 'القيمة']
        : ['Indicateur', 'Valeur']

    const summaryRows: Array<[string, string | number]> =
      locale === 'ar'
        ? [
            ['السنة', params.year],
            ['العدادات النشطة / الإجمالي', `${kpis.meters.active} / ${kpis.meters.total}`],
            ['عدد الفواتير', kpis.invoices.count],
            ['المبلغ المفوتر (د.ت)', kpis.invoices.totalAmount.toFixed(3)],
            ['المبلغ المدفوع (د.ت)', kpis.invoices.paidAmount.toFixed(3)],
            ['المتبقي (د.ت)', kpis.invoices.outstanding.toFixed(3)],
            ['نسبة الاستخلاص (%)', kpis.invoices.recoveryRate],
            ['الوفورات (التطهير المسترد)', kpis.sanitation.savings.toFixed(3)],
            ['المقارنة السنوية (د.ت)', kpis.comparison.deltaAmount.toFixed(3)],
          ]
        : [
            ['Année', params.year],
            ['Compteurs actifs / total', `${kpis.meters.active} / ${kpis.meters.total}`],
            ['Nombre de factures', kpis.invoices.count],
            ['Montant facturé (DT)', kpis.invoices.totalAmount.toFixed(3)],
            ['Montant payé (DT)', kpis.invoices.paidAmount.toFixed(3)],
            ['Reste dû (DT)', kpis.invoices.outstanding.toFixed(3)],
            ['Taux de recouvrement (%)', kpis.invoices.recoveryRate],
            ['Économies assainissement (DT)', kpis.sanitation.savings.toFixed(3)],
            ['Variation annuelle (DT)', kpis.comparison.deltaAmount.toFixed(3)],
          ]

    const monthHeader = locale === 'ar' ? ['الشهر', 'المجموع (د.ت)', 'العدد'] : ['Mois', 'Total (DT)', 'Factures']
    const monthRows = series.map((p) => [p.month, p.total.toFixed(3), p.count])

    return (
      '\uFEFF' +
      [headers, ...summaryRows, [], monthHeader, ...monthRows]
        .map((row) => row.join(','))
        .join('\n')
    )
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
