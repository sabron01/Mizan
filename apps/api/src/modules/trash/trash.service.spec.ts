import { ConflictException, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../../prisma/prisma.service'
import { AuditService } from '../audit/audit.service'
import { TrashService } from './trash.service'

const makePrisma = () => ({
  meter: { findMany: jest.fn(), findFirst: jest.fn(), update: jest.fn(), delete: jest.fn() },
  place: { findMany: jest.fn(), findFirst: jest.fn(), update: jest.fn(), delete: jest.fn() },
  reading: { findMany: jest.fn(), findFirst: jest.fn(), update: jest.fn(), delete: jest.fn() },
  invoice: { findMany: jest.fn(), findFirst: jest.fn(), update: jest.fn(), delete: jest.fn() },
  auditLog: { create: jest.fn() },
})

describe('TrashService', () => {
  let service: TrashService
  let prisma: ReturnType<typeof makePrisma>
  let audit: AuditService

  beforeEach(() => {
    jest.clearAllMocks()
    prisma = makePrisma()
    prisma.meter.findMany.mockResolvedValue([])
    prisma.place.findMany.mockResolvedValue([])
    prisma.reading.findMany.mockResolvedValue([])
    prisma.invoice.findMany.mockResolvedValue([])
    prisma.auditLog.create.mockResolvedValue({})
    audit = new AuditService(prisma as unknown as PrismaService)
    service = new TrashService(prisma as unknown as PrismaService, audit)
  })

  it('liste les éléments supprimés de chaque table', async () => {
    prisma.meter.findMany.mockResolvedValue([{ id: 'meter-1' }])
    prisma.place.findMany.mockResolvedValue([{ id: 'place-1' }, { id: 'place-2' }])

    const result = await service.list()
    expect(result.counts.meters).toBe(1)
    expect(result.counts.places).toBe(2)
    expect(result.counts.total).toBe(3)
    expect(prisma.meter.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { deletedAt: { not: null } } }),
    )
  })

  it('restaure un compteur supprimé et journalise l action', async () => {
    prisma.meter.findFirst.mockResolvedValue({ id: 'meter-1', deletedAt: new Date() })
    prisma.meter.update.mockResolvedValue({ id: 'meter-1', deletedAt: null })

    const result = await service.restore('meters', 'meter-1', 'user-1')
    expect(result.ok).toBe(true)
    expect(prisma.meter.update).toHaveBeenCalledWith({
      where: { id: 'meter-1' },
      data: { deletedAt: null },
    })
    expect(prisma.auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ action: 'trash.restored', entityId: 'meter-1' }),
      }),
    )
  })

  it('refuse de restaurer un élément absent de la corbeille', async () => {
    prisma.place.findFirst.mockResolvedValue(null)
    await expect(service.restore('places', 'place-404', 'user-1')).rejects.toThrow(NotFoundException)
  })

  it('purge un relevé et journalise l action', async () => {
    prisma.reading.findFirst.mockResolvedValue({ id: 'reading-1', deletedAt: new Date() })
    prisma.reading.delete.mockResolvedValue({ id: 'reading-1' })

    const result = await service.purge('readings', 'reading-1', 'user-1')
    expect(result.ok).toBe(true)
    expect(prisma.reading.delete).toHaveBeenCalledWith({ where: { id: 'reading-1' } })
    expect(prisma.auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ action: 'trash.purged', entityId: 'reading-1' }),
      }),
    )
  })

  it('bloque la purge si l élément est encore référencé', async () => {
    prisma.meter.findFirst.mockResolvedValue({ id: 'meter-1', deletedAt: new Date() })
    prisma.meter.delete.mockRejectedValue(new Error('FK constraint'))

    await expect(service.purge('meters', 'meter-1', 'user-1')).rejects.toThrow(ConflictException)
  })
})
