import { PrismaService } from '../../prisma/prisma.service'
import { QualityService } from './quality.service'

const makePrisma = () => ({
  invoice: { findMany: jest.fn() },
  reading: { findMany: jest.fn() },
  place: { findMany: jest.fn() },
  meter: { findMany: jest.fn() },
  sanitationRule: { findMany: jest.fn() },
  correspondenceTemplate: { findMany: jest.fn() },
})

describe('QualityService', () => {
  let service: QualityService
  let prisma: ReturnType<typeof makePrisma>

  beforeEach(() => {
    jest.clearAllMocks()
    prisma = makePrisma()
    prisma.invoice.findMany.mockResolvedValue([])
    prisma.reading.findMany.mockResolvedValue([])
    prisma.place.findMany.mockResolvedValue([])
    prisma.meter.findMany.mockResolvedValue([])
    prisma.sanitationRule.findMany.mockResolvedValue([])
    prisma.correspondenceTemplate.findMany.mockResolvedValue([])
    service = new QualityService(prisma as unknown as PrismaService)
  })

  it('retourne un rapport vide quand aucune anomalie n est detectee', async () => {
    const report = await service.getAnomalies()
    expect(report.counts.total).toBe(0)
    expect(report.duplicates).toHaveLength(0)
    expect(report.orphans).toHaveLength(0)
    expect(report.inconsistencies).toHaveLength(0)
    expect(report.missingTranslations).toHaveLength(0)
  })

  it('detecte les doublons, totaux incoherents et impayes', async () => {
    prisma.invoice.findMany.mockResolvedValue([
      {
        id: 'inv-1',
        number: 'FAC-1',
        sonedeInvoiceNumber: 'SND-99',
        totalAmount: 100,
        paidAmount: 10,
        invoiceDate: new Date('2026-01-01'),
        dueDate: new Date('2026-01-31'),
        lines: [{ amount: 100 }],
      },
      {
        id: 'inv-2',
        number: 'FAC-2',
        sonedeInvoiceNumber: 'SND-99',
        totalAmount: 200,
        paidAmount: 250,
        invoiceDate: new Date('2026-02-01'),
        dueDate: new Date('2026-01-15'),
        lines: [{ amount: 150 }],
      },
    ] as any)

    const report = await service.getAnomalies()
    expect(report.counts.duplicates).toBe(1)
    expect(report.duplicates[0].label).toContain('SND-99')
    expect(report.inconsistencies.some((item) => item.type === 'invoice_total_mismatch')).toBe(true)
    expect(report.inconsistencies.some((item) => item.type === 'invoice_overpaid')).toBe(true)
    expect(report.inconsistencies.some((item) => item.type === 'invoice_due_before_date')).toBe(true)
  })

  it('detecte les orphelins et traductions manquantes', async () => {
    prisma.place.findMany
      .mockResolvedValueOnce([{ id: 'place-1', code: 'P1', nameFr: 'Lieu 1' }])
      .mockResolvedValueOnce([{ id: 'place-1', code: 'P1', nameFr: 'Lieu 1' }])
    prisma.meter.findMany.mockResolvedValue([{ id: 'meter-1', code: 'CTR-1' }])
    prisma.sanitationRule.findMany.mockResolvedValue([{ id: 'rule-1', code: 'R1', labelFr: 'Règle' }])
    prisma.correspondenceTemplate.findMany.mockResolvedValue([
      { id: 'tpl-1', code: 'T1', labelFr: 'Modèle' },
    ])

    const report = await service.getAnomalies()
    expect(report.orphans.some((item) => item.type === 'place_without_meters')).toBe(true)
    expect(report.orphans.some((item) => item.type === 'meter_without_readings')).toBe(true)
    expect(report.missingTranslations).toHaveLength(3)
  })
})
