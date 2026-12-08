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
import { InvoicesService } from './invoices.service'
import {
  invoiceSchema,
  updateInvoiceSchema,
  invoiceStatusSchema,
  invoiceLineSchema,
} from './invoices.schemas'

type InvoiceInput = z.infer<typeof invoiceSchema>
type InvoiceUpdate = z.infer<typeof updateInvoiceSchema>
type InvoiceStatusInput = z.infer<typeof invoiceStatusSchema>

const makePrisma = () => ({
  meter: { findUnique: jest.fn(), findFirst: jest.fn() },
  billingPeriod: { findUnique: jest.fn() },
  tariff: { findFirst: jest.fn() },
  invoice: {
    findUnique: jest.fn(),
    findFirst: jest.fn(),
    findMany: jest.fn(),
    count: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  },
  invoiceLine: { createMany: jest.fn(), deleteMany: jest.fn() },
  invoiceStatusHistory: { create: jest.fn(), findMany: jest.fn() },
  payment: { create: jest.fn() },
  sanitationAlert: { create: jest.fn() },
  user: { findMany: jest.fn() },
  auditLog: { create: jest.fn() },
  $transaction: jest.fn(),
})

describe('InvoicesService', () => {
  let service: any
  let prisma: ReturnType<typeof makePrisma>
  let audit: AuditService

  beforeEach(() => {
    jest.clearAllMocks()
    prisma = makePrisma() as any
    jest.mocked(prisma.$transaction).mockImplementation((fn: any) => fn(prisma))
    audit = new AuditService(prisma as unknown as PrismaService)
    service = new InvoicesService(
      prisma as unknown as PrismaService,
      audit,
    )
  })

  describe('create', () => {
    const actorId = 'user-1'
    const input = {
      meterId: 'meter-1',
      invoiceDate: new Date('2026-01-15'),
      dueDate: new Date('2026-02-15'),
      lines: [
        { type: 'water', labelFr: 'Consommation', labelAr: 'استهلاك', quantity: 20, unitPrice: 1.5, position: 0 },
        { type: 'fixed', labelFr: 'Redevance fixe', labelAr: 'رedevance ثابتة', quantity: 1, unitPrice: 2, position: 1 },
      ],
    }

    beforeEach(() => {
      jest.mocked(prisma.meter.findUnique).mockResolvedValue({ id: 'meter-1', deletedAt: null } as any)
      jest.mocked(prisma.invoice.count).mockResolvedValue(0)
      jest.mocked(prisma.invoice.create).mockResolvedValue({
        id: 'inv-1',
        number: 'FAC-2026-0001',
        ...input,
        createdById: actorId,
      } as any)
      jest.mocked(prisma.auditLog.create).mockResolvedValue({})
    })

    it('creates invoice with calculated totals and lines', async () => {
      const result = await service.create(input as any, actorId)
      expect(result.id).toBe('inv-1')
      expect(result.number).toBe('FAC-2026-0001')
      expect(prisma.invoice.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            waterAmount: 30,
            fixedFees: 2,
            totalAmount: 32,
            quantityM3: 20,
            status: 'draft',
            createdById: actorId,
          }),
        }),
      )
      expect(prisma.invoice.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            lines: expect.objectContaining({
              create: expect.arrayContaining([
                expect.objectContaining({ type: 'water', amount: 30 }),
                expect.objectContaining({ type: 'fixed', amount: 2 }),
              ]),
            }),
          }),
        }),
      )
    })

    it('uses the tariff for the meter category and billing exercise', async () => {
      jest.mocked(prisma.meter.findUnique).mockResolvedValue({
        id: 'meter-1',
        deletedAt: null,
        place: { categoryId: 'category-1' },
      } as any)
      jest.mocked(prisma.billingPeriod.findUnique).mockResolvedValue({
        id: 'period-1',
        exerciseId: 'exercise-1',
        status: 'open',
        exercise: { status: 'open' },
      } as any)
      jest.mocked(prisma.tariff.findFirst).mockResolvedValue({
        pricePerM3: '1.500',
        sanitationRate: '0.2000',
        fixedFee: '2.000',
      } as any)

      await service.create({ ...input, periodId: 'period-1' } as any, actorId)

      expect(prisma.tariff.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            categoryId: 'category-1',
            exerciseId: 'exercise-1',
          }),
        }),
      )
      expect(prisma.invoice.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            waterAmount: 30,
            sanitationAmount: 4,
            fixedFees: 2,
            totalAmount: 36,
          }),
        }),
      )
    })

    it('throws 400 when due date before invoice date', async () => {
      jest.mocked(prisma.meter.findUnique).mockResolvedValue({ id: 'meter-1', deletedAt: null } as any)
      await expect(
        service.create(
          { ...input, dueDate: new Date('2026-01-10') } as any,
          actorId,
        ),
      ).rejects.toMatchObject({ response: { code: 'INVALID_DUE_DATE' } })
    })

    it('throws 404 when meter not found', async () => {
      jest.mocked(prisma.meter.findUnique).mockResolvedValue(null)
      await expect(service.create(input as any, actorId)).rejects.toThrow(
        NotFoundException,
      )
    })
  })

  describe('submit', () => {
    it('passe un brouillon en attente de vérification', async () => {
      jest.mocked(prisma.invoice.findFirst).mockResolvedValue({
        id: 'inv-1',
        number: 'FAC-2026-0001',
        status: 'draft',
        createdById: 'creator-1',
        meter: { id: 'meter-1', code: 'M-001' },
      } as any)
      jest.mocked(prisma.invoice.update).mockResolvedValue({
        id: 'inv-1',
        status: 'to_verify',
      } as any)
      jest.mocked(prisma.invoiceStatusHistory.create).mockResolvedValue({})
      jest.mocked(prisma.auditLog.create).mockResolvedValue({})

      const result = await service.submit('inv-1', 'creator-1')
      expect(result.status).toBe('to_verify')
      expect(prisma.invoice.update).toHaveBeenCalledWith(
        expect.objectContaining({ data: expect.objectContaining({ status: 'to_verify' }) }),
      )
    })
  })

  describe('changeStatus', () => {
    const actorId = 'user-1'
    const invoice = {
      id: 'inv-1',
      number: 'FAC-2026-0001',
      status: 'to_verify',
      createdById: 'creator-1',
      meter: { id: 'meter-1', code: 'M-001' },
    }

    beforeEach(() => {
      jest.mocked(prisma.invoice.findFirst).mockResolvedValue(invoice as any)
      jest.mocked(prisma.invoice.update).mockResolvedValue({ ...invoice, status: 'validated' } as any)
      jest.mocked(prisma.invoiceStatusHistory.create).mockResolvedValue({})
      jest.mocked(prisma.auditLog.create).mockResolvedValue({})
    })

    it('validates invoice when actor is not the creator', async () => {
      const result = await service.changeStatus(
        'inv-1',
        { status: 'validated', reason: 'OK' } as any,
        'other-user',
      )
      expect(result.status).toBe('validated')
      expect(prisma.invoiceStatusHistory.create).toHaveBeenCalledWith({
        data: {
          invoiceId: 'inv-1',
          oldStatus: 'to_verify',
          newStatus: 'validated',
          reason: 'OK',
          actorId: 'other-user',
        },
      })
    })

    it('throws 409 SELF_VALIDATION_FORBIDDEN when creator validates own invoice', async () => {
      await expect(
        service.changeStatus(
          'inv-1',
          { status: 'validated', reason: 'OK' } as any,
          'creator-1',
        ),
      ).rejects.toMatchObject({ response: { code: 'SELF_VALIDATION_FORBIDDEN' } })
    })

    it('throws 409 INVALID_TRANSITION for invalid transition', async () => {
      await expect(
        service.changeStatus(
          'inv-1',
          { status: 'paid', reason: 'OK' } as any,
          'other-user',
        ),
      ).rejects.toMatchObject({ response: { code: 'INVALID_TRANSITION' } })
    })
  })

  describe('exportCsv', () => {
    beforeEach(() => {
      jest.mocked(prisma.invoice.findMany).mockResolvedValue([
        {
          id: 'inv-1',
          number: 'FAC-2026-0001',
          meter: { code: 'M-001', sonedeNumber: '123456', place: { nameFr: 'Lieu A', nameAr: null } },
          period: { labelFr: 'T1', labelAr: null },
          invoiceDate: new Date('2026-04-05'),
          dueDate: new Date('2026-05-05'),
          quantityM3: new Prisma.Decimal(20),
          totalAmount: new Prisma.Decimal(32),
          paidAmount: new Prisma.Decimal(10),
          status: 'to_verify',
          createdBy: { firstName: 'Ali', lastName: 'Ben' },
          validatedBy: null,
        },
      ])
    })

    it('generates CSV with headers and rows', async () => {
      const csv = await service.exportCsv({ status: 'to_verify' })
      const lines = csv.split('\n')
      expect(lines[0]).toContain('Numéro')
      expect(lines[1]).toContain('FAC-2026-0001')
      expect(lines[1]).toContain('M-001')
      expect(lines[1]).toContain('32.000')
      expect(lines[1]).toContain('10.000')
      expect(lines[1]).toContain('22.000')
    })

    it('localizes CSV headers and statuses in Arabic', async () => {
      const csv = await service.exportCsv({ status: 'to_verify', locale: 'ar' })
      const lines = csv.split('\n')
      expect(lines[0]).toContain('الرقم')
      expect(lines[0]).toContain('الحالة')
      expect(lines[1]).toContain('قيد التحقق')
    })
  })

  describe('sanitation alert automation and lifecycle', () => {
    it('auto-creates sanitation alert when category is sanitationExempt', async () => {
      jest.mocked(prisma.meter.findUnique).mockResolvedValue({
        id: 'meter-1',
        deletedAt: null,
        place: {
          categoryId: 'cat-1',
          category: { sanitationExempt: true, labelFr: 'Jardin', labelAr: 'الحديقة' },
        },
      } as any)
      jest.mocked(prisma.invoice.count).mockResolvedValue(0)
      jest.mocked(prisma.invoice.create).mockResolvedValue({
        id: 'inv-exempt',
        number: 'FAC-2026-0001',
      } as any)
      jest.mocked(prisma.sanitationAlert.create).mockResolvedValue({ id: 'alert-1' } as any)
      jest.mocked(prisma.auditLog.create).mockResolvedValue({})

      await service.create(
        {
          meterId: 'meter-1',
          invoiceDate: new Date('2026-01-15'),
          lines: [
            { type: 'water', labelFr: 'Eau', quantity: 10, unitPrice: 1, position: 0 },
            { type: 'sanitation', labelFr: 'Assainissement', quantity: 1, unitPrice: 5, position: 1 },
          ],
        } as any,
        'user-1',
      )

      expect(prisma.sanitationAlert.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            invoiceId: 'inv-exempt',
            meterId: 'meter-1',
            amount: 5,
            status: 'to_review',
          }),
        }),
      )
    })

    it('throws REASON_REQUIRED when disputing or cancelling without reason', async () => {
      jest.mocked(prisma.invoice.findFirst).mockResolvedValue({
        id: 'inv-1',
        number: 'FAC-2026-0001',
        status: 'validated',
        createdById: 'creator-1',
      } as any)

      await expect(
        service.changeStatus('inv-1', { status: 'disputed' } as any, 'other-user'),
      ).rejects.toMatchObject({ response: { code: 'REASON_REQUIRED' } })

      await expect(
        service.changeStatus('inv-1', { status: 'cancelled' } as any, 'other-user'),
      ).rejects.toMatchObject({ response: { code: 'REASON_REQUIRED' } })
    })

    it('records partial and full payments and rejects overpayment', async () => {
      jest.mocked(prisma.invoice.findFirst).mockResolvedValue({
        id: 'inv-1',
        status: 'validated',
        totalAmount: new Prisma.Decimal(100),
        paidAmount: new Prisma.Decimal(40),
      } as any)
      jest.mocked(prisma.payment.create).mockResolvedValue({ id: 'pay-1' } as any)
      jest.mocked(prisma.invoice.update).mockResolvedValue({
        id: 'inv-1',
        status: 'partially_paid',
        paidAmount: 70,
      } as any)
      jest.mocked(prisma.invoiceStatusHistory.create).mockResolvedValue({})
      jest.mocked(prisma.auditLog.create).mockResolvedValue({})

      const partial = await service.recordPayment(
        'inv-1',
        { amount: 30, paymentDate: new Date('2026-02-01'), method: 'virement' },
        'user-2',
      )
      expect(partial.invoice.status).toBe('partially_paid')
      expect(prisma.payment.create).toHaveBeenCalledTimes(1)

      await expect(
        service.recordPayment(
          'inv-1',
          { amount: 80, paymentDate: new Date('2026-02-01'), method: 'virement' },
          'user-2',
        ),
      ).rejects.toMatchObject({ response: { code: 'OVERPAYMENT_NOT_ALLOWED' } })
    })

    it('enriches statusHistory actors in get()', async () => {
      jest.mocked(prisma.invoice.findFirst).mockResolvedValue({
        id: 'inv-1',
        statusHistory: [{ id: 'h-1', actorId: 'user-2', newStatus: 'validated' }],
        payments: [],
      } as any)
      jest.mocked(prisma.user.findMany).mockResolvedValue([
        { id: 'user-2', firstName: 'Leïla', lastName: 'Ben Salah' },
      ])

      const result = await service.get('inv-1')
      expect(result.statusHistory[0].actor).toEqual({
        id: 'user-2',
        firstName: 'Leïla',
        lastName: 'Ben Salah',
      })
    })
  })
})
