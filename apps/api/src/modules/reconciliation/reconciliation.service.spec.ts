import { ConflictException, Injectable, NotFoundException } from '@nestjs/common'
import { z } from 'zod'
import { PrismaService } from '../../prisma/prisma.service'
import { AuditService } from '../audit/audit.service'
import { ReconciliationService } from './reconciliation.service'
import {
  reconciliationFindingSchema,
  updateReconciliationFindingSchema,
  regularizeFindingSchema,
} from './reconciliation.schemas'

type ReconciliationFindingInput = z.infer<typeof reconciliationFindingSchema>
type ReconciliationFindingUpdate = z.infer<typeof updateReconciliationFindingSchema>

const makePrisma = () => ({
  meter: { findUnique: jest.fn() },
  reconciliationFinding: {
    findMany: jest.fn(),
    count: jest.fn(),
    findFirst: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  },
  reading: { findMany: jest.fn() },
  invoice: { findMany: jest.fn(), findUnique: jest.fn() },
  auditLog: { create: jest.fn() },
  $transaction: jest.fn(),
})

describe('ReconciliationService', () => {
  let service: any
  let prisma: ReturnType<typeof makePrisma>
  let audit: AuditService

  beforeEach(() => {
    jest.clearAllMocks()
    prisma = makePrisma() as any
    jest.mocked(prisma.$transaction).mockImplementation((fn: any) => fn(prisma))
    audit = new AuditService(prisma as unknown as PrismaService)
    service = new ReconciliationService(
      prisma as unknown as PrismaService,
      audit,
    )
  })

  describe('createFinding', () => {
    const input = {
      meterId: 'meter-1',
      periodId: null,
      readingId: null,
      billedQuantity: 100,
      actualQuantity: 90,
      unitPrice: 2,
      status: 'pending',
      resolutionType: null,
      resolutionRef: null,
      notes: null,
    } as ReconciliationFindingInput

    beforeEach(() => {
      jest.mocked(prisma.meter.findUnique).mockResolvedValue({ id: 'meter-1' } as any)
      jest.mocked(prisma.reconciliationFinding.create).mockResolvedValue({ id: 'finding-1' } as any)
      jest.mocked(prisma.auditLog.create).mockResolvedValue({})
    })

    it("calcule l'écart et persiste l'alerte en attente", async () => {
      const result = await service.createFinding(input, 'user-1')
      expect(result.id).toBe('finding-1')
      expect(prisma.reconciliationFinding.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            meterId: 'meter-1',
            billedQuantity: expect.anything(),
            actualQuantity: expect.anything(),
            status: 'pending',
          }),
        }),
      )
      expect(prisma.auditLog.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ action: 'reconciliation_finding.created', entityId: 'finding-1' }),
        }),
      )
    })

    it('lève 404 si le compteur est introuvable', async () => {
      jest.mocked(prisma.meter.findUnique).mockResolvedValue(null)
      await expect(service.createFinding(input, 'user-1')).rejects.toThrow(NotFoundException)
    })
  })

  describe('getMaterialityThreshold', () => {
    it('retourne le seuil par défaut', async () => {
      const threshold = await service.getMaterialityThreshold()
      expect(threshold.materialityThresholdM3).toBe(1)
    })
  })

  describe('computeMeterGaps', () => {
    it('calcule les écarts entre facturé et réel', async () => {
      jest.mocked(prisma.meter.findUnique).mockResolvedValue({ id: 'meter-1' } as any)
      jest.mocked(prisma.reading.findMany).mockResolvedValue([
        { id: 'reading-1', quantity: 90 },
      ] as any)
      jest.mocked(prisma.invoice.findMany).mockResolvedValue([
        { id: 'inv-1', quantityM3: 100, totalAmount: 200 },
      ] as any)

      const gaps = await service.computeMeterGaps('meter-1')
      expect(gaps.billedQuantity).toBe(100)
      expect(gaps.actualQuantity).toBe(90)
      expect(gaps.quantityGap).toBe(-10)
      expect(gaps.amountGap).toBeCloseTo(-20)
    })
  })

  describe('claimFinding', () => {
    it('réclame un écart ouvert', async () => {
      jest.mocked(prisma.reconciliationFinding.findFirst).mockResolvedValue({
        id: 'finding-1',
        status: 'pending',
      } as any)
      jest.mocked(prisma.reconciliationFinding.update).mockResolvedValue({ id: 'finding-1', status: 'claimed' } as any)
      jest.mocked(prisma.auditLog.create).mockResolvedValue({})

      const result = await service.claimFinding('finding-1', { reason: 'Litige client' } as any, 'user-1')
      expect(result.status).toBe('claimed')
      expect(prisma.auditLog.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ action: 'reconciliation_finding.claimed', entityId: 'finding-1' }),
        }),
      )
    })

    it('lève 409 FINDING_NOT_OPEN quand l écart est clôturé', async () => {
      jest.mocked(prisma.reconciliationFinding.findFirst).mockResolvedValue({
        id: 'finding-1',
        status: 'closed',
      } as any)

      await expect(
        service.claimFinding('finding-1', { reason: 'Litige client' } as any, 'user-1'),
      ).rejects.toMatchObject({ response: { code: 'FINDING_NOT_OPEN' } })
    })
  })
})
