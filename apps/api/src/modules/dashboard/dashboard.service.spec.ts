import { PrismaService } from '../../prisma/prisma.service'
import { DashboardService } from './dashboard.service'

const makePrisma = () => ({
  meter: { groupBy: jest.fn() },
  invoice: {
    aggregate: jest.fn(),
    count: jest.fn(),
    findMany: jest.fn(),
  },
  sanitationAlert: { groupBy: jest.fn() },
  reconciliationFinding: { count: jest.fn() },
  $queryRaw: jest.fn(),
})

describe('DashboardService', () => {
  let service: DashboardService
  let prisma: ReturnType<typeof makePrisma>

  beforeEach(() => {
    jest.clearAllMocks()
    prisma = makePrisma()
    service = new DashboardService(prisma as unknown as PrismaService)
  })

  it('computes KPIs, sanitation savings and annual comparison', async () => {
    prisma.meter.groupBy.mockResolvedValue([
      { status: 'active', _count: { _all: 10 } },
      { status: 'stopped', _count: { _all: 2 } },
    ])
    prisma.invoice.aggregate
      .mockResolvedValueOnce({
        _sum: { totalAmount: 1200, paidAmount: 900, sanitationAmount: 150, quantityM3: 500 },
        _count: { _all: 12 },
      })
      .mockResolvedValueOnce({ _sum: { totalAmount: 1200 } })
      .mockResolvedValueOnce({ _sum: { totalAmount: 1000 } })
    prisma.invoice.count.mockResolvedValue(3)
    prisma.sanitationAlert.groupBy.mockResolvedValue([
      { status: 'to_review', _count: { _all: 2 }, _sum: { amount: 80, refundedAmount: 0 } },
      { status: 'refunded', _count: { _all: 1 }, _sum: { amount: 50, refundedAmount: 45 } },
    ])
    prisma.reconciliationFinding.count.mockResolvedValue(4)

    const kpis = await service.kpis({ year: 2026 })
    expect(kpis.meters.total).toBe(12)
    expect(kpis.meters.active).toBe(10)
    expect(kpis.invoices.outstanding).toBe(300)
    expect(kpis.invoices.recoveryRate).toBe(75)
    expect(kpis.sanitation.savings).toBe(45)
    expect(kpis.sanitation.amount).toBe(80)
    expect(prisma.sanitationAlert.groupBy).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          invoice: {
            is: {
              invoiceDate: {
                gte: new Date(Date.UTC(2026, 0, 1)),
                lt: new Date(Date.UTC(2027, 0, 1)),
              },
            },
          },
        },
      }),
    )
    expect(kpis.comparison).toEqual({
      year: 2026,
      previousYear: 2025,
      currentTotal: 1200,
      previousTotal: 1000,
      deltaAmount: 200,
      deltaPercent: 20,
    })
  })

  it('exports localized dashboard CSV', async () => {
    prisma.meter.groupBy.mockResolvedValue([])
    prisma.invoice.aggregate.mockResolvedValue({
      _sum: { totalAmount: 0, paidAmount: 0, sanitationAmount: 0, quantityM3: 0 },
      _count: { _all: 0 },
    })
    prisma.invoice.count.mockResolvedValue(0)
    prisma.sanitationAlert.groupBy.mockResolvedValue([])
    prisma.reconciliationFinding.count.mockResolvedValue(0)
    prisma.$queryRaw.mockResolvedValue([{ month: '2026-01', total: '250.5', count: BigInt(2) }])

    const csvFr = await service.exportCsv({ year: 2026, locale: 'fr' })
    expect(csvFr).toContain('Indicateur,Valeur')
    expect(csvFr).toContain('2026-01,250.500,2')

    const csvAr = await service.exportCsv({ year: 2026, locale: 'ar' })
    expect(csvAr).toContain('المؤشر,القيمة')
  })
})
