import { Injectable, NotFoundException } from '@nestjs/common'
import { z } from 'zod'
import { PrismaService } from '../../prisma/prisma.service'
import { AuditService } from '../audit/audit.service'
import { ReportsService } from './reports.service'
import { generateReportSchema } from './reports.schemas'

type GenerateReportInput = z.infer<typeof generateReportSchema>

const makePrisma = () => ({
  invoice: { findMany: jest.fn(), count: jest.fn(), aggregate: jest.fn() },
  sanitationAlert: { aggregate: jest.fn(), count: jest.fn() },
  reconciliationFinding: { aggregate: jest.fn(), count: jest.fn() },
  meter: { count: jest.fn() },
  documentSequence: { findUnique: jest.fn(), create: jest.fn() },
  documentRegistry: { create: jest.fn(), findUnique: jest.fn() },
  auditLog: { create: jest.fn() },
  $transaction: jest.fn(),
})

describe('ReportsService', () => {
  let service: any
  let prisma: ReturnType<typeof makePrisma>
  let audit: AuditService

  beforeEach(() => {
    jest.clearAllMocks()
    prisma = makePrisma() as any
    audit = new AuditService(prisma as unknown as PrismaService)
    service = new ReportsService(prisma as unknown as PrismaService, audit)
  })

  describe('getKpis', () => {
    it('agrège les indicateurs de synthèse', async () => {
      jest.mocked(prisma.invoice.findMany).mockResolvedValue([
        { quantityM3: 120, waterAmount: 240, sanitationAmount: 30, fixedFees: 20, otherFees: 10, totalAmount: 300, paidAmount: 100 },
      ] as any)
      jest.mocked(prisma.sanitationAlert.aggregate).mockResolvedValue({ _sum: { claimedAmount: 50, obtainedAmount: 40, refundedAmount: 10 }, _count: 2 } as any)
      jest.mocked(prisma.reconciliationFinding.aggregate).mockResolvedValue({ _count: 1 } as any)
      jest.mocked(prisma.meter.count).mockResolvedValue(12)

      const kpis = await service.getKpis({ from: '2026-01-01', to: '2026-12-31', locale: 'fr' })
      expect(kpis.invoices.count).toBe(1)
      expect(kpis.invoices.totalAmount).toBe(300)
      expect(kpis.invoices.outstanding).toBe(200)
      expect(kpis.quantityM3).toBe(120)
      expect(kpis.sanitation.alerts).toBe(2)
      expect(kpis.reconciliation.findings).toBe(1)
    })
  })

  describe('generate', () => {
    beforeEach(() => {
      jest.mocked(prisma.invoice.findMany).mockResolvedValue([] as any)
      jest.mocked(prisma.sanitationAlert.aggregate).mockResolvedValue({ _sum: { claimedAmount: 0, obtainedAmount: 0, refundedAmount: 0 }, _count: 0 } as any)
      jest.mocked(prisma.reconciliationFinding.aggregate).mockResolvedValue({ _count: 0 } as any)
      jest.mocked(prisma.meter.count).mockResolvedValue(0)
    })

    it('génère et enregistre un rapport', async () => {
      jest.mocked(prisma.documentSequence.findUnique).mockResolvedValue({ type: 'RAPPORT', year: 2026, prefix: 'RPT', nextNumber: 7 } as any)
      jest.mocked(prisma.documentSequence.create).mockResolvedValue({ type: 'RAPPORT', year: 2026, prefix: 'RPT', nextNumber: 8 } as any)
      jest.mocked(prisma.documentRegistry.create).mockResolvedValue({ id: 'doc-1', documentType: 'synthese', reference: 'RPT-7', locale: 'fr', generatedAt: new Date() } as any)
      jest.mocked(prisma.auditLog.create).mockResolvedValue({})

      const result = await service.generate({ type: 'synthese', locale: 'fr' } as GenerateReportInput, 'user-1')
      expect(result.reference).toBe('RPT-7')
      expect(prisma.documentRegistry.create).toHaveBeenCalled()
      expect(prisma.auditLog.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ action: 'report.generated', entityId: 'doc-1' }),
        }),
      )
    })
  })

  describe('get', () => {
    it('lève 404 si le rapport est introuvable', async () => {
      jest.mocked(prisma.documentRegistry.findUnique).mockResolvedValue(null)
      await expect(service.get('doc-404')).rejects.toThrow(NotFoundException)
    })
  })
})
