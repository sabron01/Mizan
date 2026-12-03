import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common'
import { z } from 'zod'
import { PrismaService } from '../../prisma/prisma.service'
import { AuditService } from '../audit/audit.service'
import { SanitationService } from './sanitation.service'
import {
  sanitationAlertSchema,
  updateSanitationAlertSchema,
} from './sanitation.schemas'

type SanitationAlertInput = z.infer<typeof sanitationAlertSchema>
type SanitationAlertUpdate = z.infer<typeof updateSanitationAlertSchema>

const makePrisma = () => ({
  sanitationRule: { findMany: jest.fn(), count: jest.fn(), findUnique: jest.fn(), create: jest.fn(), update: jest.fn(), delete: jest.fn() },
  sanitationAlert: {
    findMany: jest.fn(),
    count: jest.fn(),
    findFirst: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    aggregate: jest.fn(),
  },
  invoice: { findUnique: jest.fn() },
  meter: { findUnique: jest.fn() },
  auditLog: { create: jest.fn() },
  $transaction: jest.fn(),
})

describe('SanitationService', () => {
  let service: any
  let prisma: ReturnType<typeof makePrisma>
  let audit: AuditService

  beforeEach(() => {
    jest.clearAllMocks()
    prisma = makePrisma() as any
    jest.mocked(prisma.$transaction).mockResolvedValue([[{ id: 'rule-1', code: 'exempt_fountain' }], 1])
    audit = new AuditService(prisma as unknown as PrismaService)
    service = new SanitationService(
      prisma as unknown as PrismaService,
      audit,
    )
  })

  describe('createAlert', () => {
    const input = {
      invoiceId: 'invoice-1',
      meterId: 'meter-1',
      ruleId: null,
      reasonFr: 'Surconsommation',
      reasonAr: null,
      amount: 150,
      assigneeId: null,
      notes: null,
    } as SanitationAlertInput

    beforeEach(() => {
      jest.mocked(prisma.invoice.findUnique).mockResolvedValue({ id: 'invoice-1' } as any)
      jest.mocked(prisma.meter.findUnique).mockResolvedValue({ id: 'meter-1' } as any)
      jest.mocked(prisma.sanitationAlert.create).mockResolvedValue({ id: 'alert-1', ...input } as any)
      jest.mocked(prisma.auditLog.create).mockResolvedValue({})
    })

    it('crée une alerte liée à une facture et un compteur', async () => {
      const result = await service.createAlert(input, 'user-1')
      expect(result.id).toBe('alert-1')
      expect(prisma.sanitationAlert.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ invoiceId: 'invoice-1', meterId: 'meter-1', amount: 150 }),
        }),
      )
      expect(prisma.auditLog.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ action: 'sanitation_alert.created', entityId: 'alert-1' }),
        }),
      )
    })

    it('lève 404 si la facture est introuvable', async () => {
      jest.mocked(prisma.invoice.findUnique).mockResolvedValue(null)
      await expect(service.createAlert(input, 'user-1')).rejects.toThrow(NotFoundException)
    })
  })

  describe('updateAlert', () => {
    beforeEach(() => {
      jest.mocked(prisma.sanitationAlert.findFirst).mockResolvedValue({
        id: 'alert-1',
        invoiceId: 'invoice-1',
        meterId: 'meter-1',
        ruleId: null,
        reasonFr: 'Surconsommation',
        reasonAr: null,
        amount: 150,
        status: 'to_review',
        assigneeId: null,
        claimedAmount: null,
        obtainedAmount: null,
        refundedAmount: null,
        notes: null,
      } as any)
      jest.mocked(prisma.sanitationAlert.update).mockResolvedValue({ id: 'alert-1', status: 'refunded' } as any)
      jest.mocked(prisma.auditLog.create).mockResolvedValue({})
    })

    it("lève 400 REFUND_AMOUNT_REQUIRED quand le remboursement est clôturant sans montant", async () => {
      await expect(
        service.updateAlert('alert-1', { status: 'refunded', refundedAmount: null } as SanitationAlertUpdate, 'user-1'),
      ).rejects.toMatchObject({ response: { code: 'REFUND_AMOUNT_REQUIRED' } })
    })

    it('clôture une alerte remboursée avec le montant remboursé', async () => {
      const result = await service.updateAlert(
        'alert-1',
        { status: 'refunded', refundedAmount: 150, notes: 'Remboursé' } as SanitationAlertUpdate,
        'user-1',
      )
      expect(result.status).toBe('refunded')
      expect(prisma.sanitationAlert.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ status: 'refunded', refundedAmount: 150 }),
        }),
      )
    })
  })

  describe('getAlertTotals', () => {
    it('agrège les totaux des alertes', async () => {
      jest.mocked(prisma.sanitationAlert.aggregate).mockResolvedValue({ _sum: { claimedAmount: 300 } } as any)
      jest.mocked(prisma.sanitationAlert.count).mockResolvedValue(2)

      const totals = await service.getAlertTotals({})
      expect(totals.count).toBe(2)
      expect(totals.claimedAmount).toBe(300)
    })
  })

  describe('listRules', () => {
    it('retourne les règles paginées', async () => {
      jest.mocked(prisma.sanitationRule.findMany).mockResolvedValue([{ id: 'rule-1', code: 'exempt_fountain' }] as any)
      jest.mocked(prisma.sanitationRule.count).mockResolvedValue(1)

      const result = await service.listRules({ page: 1, pageSize: 20 })
      expect(result.total).toBe(1)
    })
  })
})
