import { NotFoundException } from '@nestjs/common'
import { Prisma } from '@prisma/client'
import { InventoryService } from './inventory.service'
import { AuditService } from '../audit/audit.service'
import { PrismaService } from '../../prisma/prisma.service'

const makePrisma = () => ({
  meter: {
    findFirst: jest.fn(),
    findMany: jest.fn(),
    create: jest.fn(),
    updateMany: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    count: jest.fn(),
  },
  place: {
    findUnique: jest.fn(),
    findFirst: jest.fn(),
    findMany: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  },
  meterCategory: { findMany: jest.fn(), findFirst: jest.fn() },
  meterStatusHistory: { findMany: jest.fn(), create: jest.fn() },
  meterAssignmentHistory: { findMany: jest.fn(), create: jest.fn() },
  reading: { aggregate: jest.fn() },
  invoice: { aggregate: jest.fn() },
  user: { findMany: jest.fn() },
  auditLog: { create: jest.fn() },
  $transaction: jest.fn(),
})

describe('InventoryService', () => {
  let service: InventoryService
  let prisma: ReturnType<typeof makePrisma>
  let audit: AuditService

  beforeEach(() => {
    jest.clearAllMocks()
    prisma = makePrisma() as any
    jest.mocked(prisma.$transaction).mockImplementation((fn: any) => fn(prisma))
    audit = new AuditService(prisma as unknown as PrismaService)
    service = new InventoryService(
      prisma as unknown as PrismaService,
      audit,
    )
  })

  describe('categories', () => {
    it('returns active categories ordered by code', async () => {
      const rows = [{ id: 'c1', code: 'E', isActive: true }]
      jest.mocked(prisma.meterCategory.findMany).mockResolvedValue(rows)
      const result = await service.categories()
      expect(result).toEqual(rows)
      expect(prisma.meterCategory.findMany).toHaveBeenCalledWith({
        where: { isActive: true },
        orderBy: { code: 'asc' },
      })
    })
  })

  describe('createPlace', () => {
    const actorId = 'user-1'
    const input = {
      code: 'P-001',
      nameFr: 'Lieu A',
      nameAr: 'مكان أ',
      categoryId: 'cat-1',
      addressFr: 'Rue 1',
      addressAr: null,
      administration: null,
      district: null,
      notes: null,
    }

    beforeEach(() => {
      jest.mocked(prisma.meterCategory.findFirst).mockResolvedValue({
        id: 'cat-1',
        isActive: true,
      } as any)
      jest.mocked(prisma.place.create).mockResolvedValue({ id: 'place-1', ...input })
      jest.mocked(prisma.auditLog.create).mockResolvedValue({})
    })

    it('creates a place and audits place.created', async () => {
      const result = await service.createPlace(input as any, actorId)
      expect(result.id).toBe('place-1')
      expect(prisma.place.create).toHaveBeenCalledWith({
        data: input,
        include: expect.any(Object),
      })
      expect(prisma.auditLog.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            actorId,
            action: 'place.created',
            entityType: 'place',
            entityId: 'place-1',
            after: input,
          }),
        }),
      )
    })

    it('throws 404 when category is inactive', async () => {
      jest.mocked(prisma.meterCategory.findFirst).mockResolvedValue(null)
      await expect(service.createPlace(input as any, actorId)).rejects.toThrow(
        NotFoundException,
      )
    })

    it('throws 409 DUPLICATE when code already exists', async () => {
      const error = new Prisma.PrismaClientKnownRequestError('Unique constraint', {
        code: 'P2002',
        clientVersion: '6.0.0',
      })
      jest.mocked(prisma.place.create).mockRejectedValue(error)
      await expect(service.createPlace(input as any, actorId)).rejects.toMatchObject({
        response: { code: 'DUPLICATE' },
      })
    })
  })

  describe('updatePlace', () => {
    const actorId = 'user-1'
    const before = { id: 'place-1', code: 'P-001', nameFr: 'Ancien', categoryId: 'cat-1' }

    beforeEach(() => {
      jest.mocked(prisma.place.findFirst).mockResolvedValue(before as any)
      jest.mocked(prisma.meterCategory.findFirst).mockResolvedValue({
        id: 'cat-1',
        isActive: true,
      } as any)
      jest.mocked(prisma.place.update).mockResolvedValue({
        id: 'place-1',
        code: 'P-001',
        nameFr: 'Nouveau',
      } as any)
      jest.mocked(prisma.auditLog.create).mockResolvedValue({})
    })

    it('updates a place and audits before/after', async () => {
      const result = await service.updatePlace('place-1', { nameFr: 'Nouveau' } as any, actorId)
      expect(result.nameFr).toBe('Nouveau')
      expect(prisma.auditLog.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            actorId,
            action: 'place.updated',
            entityType: 'place',
            entityId: 'place-1',
            before: expect.any(Object),
            after: { nameFr: 'Nouveau' },
          }),
        }),
      )
    })

    it('throws 404 when place does not exist', async () => {
      jest.mocked(prisma.place.findFirst).mockResolvedValue(null)
      await expect(
        service.updatePlace('place-1', { nameFr: 'X' } as any, actorId),
      ).rejects.toThrow(NotFoundException)
    })
  })

  describe('removePlace', () => {
    const actorId = 'user-1'

    it('throws 409 CONFLICT when place has meters', async () => {
      const place = { id: 'place-1', meters: [{ id: 'm1' }] }
      jest.mocked(prisma.place.findFirst).mockResolvedValue(place as any)
      await expect(service.removePlace('place-1', actorId)).rejects.toMatchObject({
        response: { code: 'PLACE_HAS_METERS' },
      })
    })

    it('soft-deletes and audits place.deleted when no meters', async () => {
      const place = { id: 'place-1', meters: [] }
      jest.mocked(prisma.place.findFirst).mockResolvedValue(place as any)
      jest.mocked(prisma.place.update).mockResolvedValue({
        id: 'place-1',
        deletedAt: new Date(),
      } as any)
      jest.mocked(prisma.auditLog.create).mockResolvedValue({})
      await service.removePlace('place-1', actorId)
      expect(prisma.place.update).toHaveBeenCalledWith({
        where: { id: 'place-1' },
        data: { deletedAt: expect.any(Date) },
      })
      expect(prisma.auditLog.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            actorId,
            action: 'place.deleted',
            entityType: 'place',
            entityId: 'place-1',
            before: expect.any(Object),
          }),
        }),
      )
    })
  })

  describe('createMeter', () => {
    const actorId = 'user-1'
    const place = { id: 'place-1' }
    const input = {
      code: 'M-001',
      sonedeNumber: '123456',
      placeId: 'place-1',
      status: 'active',
      installedAt: new Date('2026-01-01'),
    }

    beforeEach(() => {
      jest.mocked(prisma.place.findFirst).mockResolvedValue(place as any)
      jest.mocked(prisma.meter.create).mockResolvedValue({ id: 'meter-1', ...input })
      jest.mocked(prisma.meterStatusHistory.create).mockResolvedValue({})
      jest.mocked(prisma.meterAssignmentHistory.create).mockResolvedValue({})
      jest.mocked(prisma.auditLog.create).mockResolvedValue({})
      jest.mocked(prisma.$transaction).mockImplementation(async (fn: any) => fn(prisma))
    })

    it('creates meter with status and assignment history in a transaction', async () => {
      const result = await service.createMeter(input as any, actorId)
      expect(result.id).toBe('meter-1')
      expect(prisma.meter.create).toHaveBeenCalled()
      expect(prisma.meterStatusHistory.create).toHaveBeenCalledWith({
        data: {
          meterId: 'meter-1',
          oldStatus: null,
          newStatus: 'active',
          reason: 'Création du compteur',
          changedBy: actorId,
        },
      })
      expect(prisma.meterAssignmentHistory.create).toHaveBeenCalledWith({
        data: {
          meterId: 'meter-1',
          fromPlaceId: null,
          toPlaceId: 'place-1',
          reason: 'Création du compteur',
          changedBy: actorId,
        },
      })
      expect(prisma.auditLog.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            actorId,
            action: 'meter.created',
            entityType: 'meter',
            entityId: 'meter-1',
            after: input,
          }),
        }),
      )
    })

    it('throws 409 DUPLICATE when code or SONEDE already exists', async () => {
      const error = new Prisma.PrismaClientKnownRequestError('Unique constraint', {
        code: 'P2002',
        clientVersion: '6.0.0',
      })
      jest.mocked(prisma.$transaction).mockRejectedValue(error)
      await expect(service.createMeter(input as any, actorId)).rejects.toMatchObject({
        response: { code: 'DUPLICATE' },
      })
    })
  })

  describe('updateMeter', () => {
    const actorId = 'user-1'
    const before = {
      id: 'meter-1',
      code: 'M-001',
      placeId: 'place-1',
      status: 'active',
      version: 1,
      latitude: null,
      longitude: null,
    }

    beforeEach(() => {
      jest.mocked(prisma.meter.findFirst).mockResolvedValue(before as any)
      jest.mocked(prisma.place.findFirst).mockResolvedValue({ id: 'place-1' } as any)
      jest.mocked(prisma.meter.updateMany).mockResolvedValue({ count: 1 })
      jest.mocked(prisma.auditLog.create).mockResolvedValue({})
    })

    it('updates a meter, increments version, and audits before/after', async () => {
      const input = {
        version: 1,
        code: 'M-001',
        placeId: 'place-1',
        notes: 'Observation',
      }
      const result = await service.updateMeter('meter-1', input as any, actorId)
      expect(result.id).toBe('meter-1')
      expect(prisma.meter.updateMany).toHaveBeenCalledWith({
        where: { id: 'meter-1', version: 1, deletedAt: null },
        data: expect.objectContaining({ version: { increment: 1 } }),
      })
      expect(prisma.auditLog.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            actorId,
            action: 'meter.updated',
            entityType: 'meter',
            entityId: 'meter-1',
            before: expect.any(Object),
            after: expect.any(Object),
          }),
        }),
      )
    })

    it('throws 409 VERSION_CONFLICT when version mismatches', async () => {
      jest.mocked(prisma.meter.updateMany).mockResolvedValue({ count: 0 })
      await expect(
        service.updateMeter('meter-1', { version: 99, code: 'M-001' } as any, actorId),
      ).rejects.toMatchObject({ response: { code: 'VERSION_CONFLICT' } })
    })

    it('throws 400 ASSIGNMENT_REASON_REQUIRED when reassigned without reason', async () => {
      await expect(
        service.updateMeter(
          'meter-1',
          { version: 1, code: 'M-001', placeId: 'place-2' } as any,
          actorId,
        ),
      ).rejects.toMatchObject({ response: { code: 'ASSIGNMENT_REASON_REQUIRED' } })
    })

    it('creates assignment history when reassigned with reason', async () => {
      const input = {
        version: 1,
        code: 'M-001',
        placeId: 'place-2',
        assignmentReason: 'Déplacement secteur',
      }
      await service.updateMeter('meter-1', input as any, actorId)
      expect(prisma.meterAssignmentHistory.create).toHaveBeenCalledWith({
        data: {
          meterId: 'meter-1',
          fromPlaceId: 'place-1',
          toPlaceId: 'place-2',
          reason: 'Déplacement secteur',
          changedBy: actorId,
        },
      })
    })

    it('does not create assignment history when place is unchanged', async () => {
      const input = {
        version: 1,
        code: 'M-001',
        placeId: 'place-1',
      }
      await service.updateMeter('meter-1', input as any, actorId)
      expect(prisma.meterAssignmentHistory.create).not.toHaveBeenCalled()
    })
  })

  describe('changeMeterStatus', () => {
    const actorId = 'user-1'
    const before = { id: 'meter-1', status: 'active', version: 1 }

    beforeEach(() => {
      jest.mocked(prisma.meter.findFirst).mockResolvedValue(before as any)
      jest.mocked(prisma.meter.updateMany).mockResolvedValue({ count: 1 })
      jest.mocked(prisma.meterStatusHistory.create).mockResolvedValue({})
      jest.mocked(prisma.auditLog.create).mockResolvedValue({})
    })

    it('returns before without changes when status is unchanged', async () => {
      const result = await service.changeMeterStatus(
        'meter-1',
        { status: 'active', reason: 'test', version: 1 } as any,
        actorId,
      )
      expect(result.status).toBe('active')
      expect(prisma.meter.updateMany).not.toHaveBeenCalled()
    })

    it('updates status, writes history, increments version, audits', async () => {
      await service.changeMeterStatus(
        'meter-1',
        { status: 'stopped', reason: 'Maintenance', version: 1 } as any,
        actorId,
      )
      expect(prisma.meter.updateMany).toHaveBeenCalledWith({
        where: { id: 'meter-1', version: 1, deletedAt: null },
        data: expect.objectContaining({
          status: 'stopped',
          version: { increment: 1 },
        }),
      })
      expect(prisma.meterStatusHistory.create).toHaveBeenCalledWith({
        data: {
          meterId: 'meter-1',
          oldStatus: 'active',
          newStatus: 'stopped',
          reason: 'Maintenance',
          changedBy: actorId,
        },
      })
      expect(prisma.auditLog.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            actorId,
            action: 'meter.status_changed',
            entityType: 'meter',
            entityId: 'meter-1',
            before: { status: 'active' },
            after: { status: 'stopped', reason: 'Maintenance' },
          }),
        }),
      )
    })

    it('throws 409 VERSION_CONFLICT on version mismatch', async () => {
      jest.mocked(prisma.meter.updateMany).mockResolvedValue({ count: 0 })
      await expect(
        service.changeMeterStatus(
          'meter-1',
          { status: 'stopped', reason: 'x', version: 99 } as any,
          actorId,
        ),
      ).rejects.toMatchObject({ response: { code: 'VERSION_CONFLICT' } })
    })
  })

  describe('getMeterSheet', () => {
    const meterId = 'meter-1'
    const meter = {
      id: meterId,
      code: 'M-001',
      status: 'active',
      place: {
        id: 'place-1',
        nameFr: 'Lieu',
        nameAr: 'مكان',
        category: { labelFr: 'Eau', labelAr: 'ماء' },
      },
      statusHistory: [
        { id: 'h1', changedBy: 'u1', oldStatus: null, newStatus: 'active', reason: 'Création', changedAt: new Date() },
      ],
      assignmentHistory: [
        { id: 'a1', changedBy: 'u1', fromPlaceId: null, toPlaceId: 'place-1', reason: 'Affectation', changedAt: new Date() },
      ],
    }

    beforeEach(() => {
      jest.mocked(prisma.meter.findFirst).mockResolvedValue(meter as any)
      jest.mocked(prisma.reading.aggregate).mockResolvedValue({
        _count: { _all: 5 },
        _sum: { quantity: 10 },
      })
      jest.mocked(prisma.invoice.aggregate).mockResolvedValue({
        _count: { _all: 3 },
        _sum: { quantityM3: 30, totalAmount: 150, paidAmount: 100 },
      })
      jest.mocked(prisma.user.findMany).mockResolvedValue([
        { id: 'u1', firstName: 'Ali', lastName: 'Ben' },
      ] as any)
    })

    it('returns meter with resolved actor names and aggregated totals', async () => {
      const result = await service.getMeterSheet(meterId)
      expect(result.id).toBe(meterId)
      expect(result.statusHistory[0].changedByName).toBe('Ali Ben')
      expect(result.assignmentHistory[0].changedByName).toBe('Ali Ben')
      expect(result.totals).toEqual({
        readingCount: 5,
        readingQuantityM3: 10,
        invoiceCount: 3,
        billedQuantityM3: 30,
        billedAmount: 150,
        paidAmount: 100,
      })
    })

    it('throws 404 when meter does not exist', async () => {
      jest.mocked(prisma.meter.findFirst).mockResolvedValue(null)
      await expect(service.getMeterSheet(meterId)).rejects.toThrow(NotFoundException)
    })
  })

  describe('updateMeterLocation', () => {
    const actorId = 'user-1'
    const before = { id: 'meter-1', latitude: 1, longitude: 2, locationVerified: false, version: 1 }

    beforeEach(() => {
      jest.mocked(prisma.meter.findFirst).mockResolvedValue(before as any)
      jest.mocked(prisma.meter.updateMany).mockResolvedValue({ count: 1 })
      jest.mocked(prisma.auditLog.create).mockResolvedValue({})
    })

    it('updates GPS coordinates, increments version, and audits', async () => {
      const input = { latitude: 33.6, longitude: 10.5, locationVerified: true, version: 1 }
      const result = await service.updateMeterLocation('meter-1', input as any, actorId)
      expect(prisma.meter.updateMany).toHaveBeenCalledWith({
        where: { id: 'meter-1', version: 1, deletedAt: null },
        data: expect.objectContaining({ version: { increment: 1 } }),
      })
      expect(prisma.auditLog.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            actorId,
            action: 'meter.location_updated',
            entityType: 'meter',
            entityId: 'meter-1',
            before: { latitude: 1, longitude: 2, locationVerified: false },
            after: input,
          }),
        }),
      )
    })

    it('throws 409 VERSION_CONFLICT on version mismatch', async () => {
      jest.mocked(prisma.meter.updateMany).mockResolvedValue({ count: 0 })
      await expect(
        service.updateMeterLocation(
          'meter-1',
          { latitude: 33.6, longitude: 10.5, version: 99 } as any,
          actorId,
        ),
      ).rejects.toMatchObject({ response: { code: 'VERSION_CONFLICT' } })
    })
  })
})
