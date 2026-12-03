import { ConflictException, NotFoundException } from '@nestjs/common'
import { z } from 'zod'
import { PrismaService } from '../../prisma/prisma.service'
import { AuditService } from '../audit/audit.service'
import { TariffsService } from './tariffs.service'
import { createTariffSchema } from './tariffs.schemas'

type CreateTariffInput = z.infer<typeof createTariffSchema>

const makePrisma = () => ({
  tariff: {
    findMany: jest.fn(),
    findFirst: jest.fn(),
    findUnique: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  },
  meterCategory: { findUnique: jest.fn() },
  exercise: { findUnique: jest.fn() },
  auditLog: { create: jest.fn() },
})

describe('TariffsService', () => {
  let service: TariffsService
  let prisma: ReturnType<typeof makePrisma>
  let audit: AuditService

  const input = {
    categoryId: 'cat-1',
    exerciseId: 'ex-1',
    pricePerM3: 1.5,
    sanitationRate: 0.1,
    fixedFee: 2,
    validFrom: new Date('2026-01-01'),
    validTo: null,
  } as CreateTariffInput

  beforeEach(() => {
    jest.clearAllMocks()
    prisma = makePrisma()
    prisma.meterCategory.findUnique.mockResolvedValue({ id: 'cat-1' })
    prisma.exercise.findUnique.mockResolvedValue({ id: 'ex-1' })
    prisma.tariff.findFirst.mockResolvedValue(null)
    prisma.auditLog.create.mockResolvedValue({})
    audit = new AuditService(prisma as unknown as PrismaService)
    service = new TariffsService(prisma as unknown as PrismaService, audit)
  })

  it('cree un tarif et journalise l action', async () => {
    prisma.tariff.create.mockResolvedValue({ id: 'tariff-1', ...input })
    const result = await service.create(input, 'user-1')
    expect(result.id).toBe('tariff-1')
    expect(prisma.tariff.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ categoryId: 'cat-1', exerciseId: 'ex-1' }),
      }),
    )
    expect(prisma.auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ action: 'tariff.created', entityId: 'tariff-1' }),
      }),
    )
  })

  it('refuse un tarif en doublon', async () => {
    prisma.tariff.findFirst.mockResolvedValue({ id: 'existing' })
    await expect(service.create(input, 'user-1')).rejects.toThrow(ConflictException)
  })

  it('leve 404 si la categorie est introuvable', async () => {
    prisma.meterCategory.findUnique.mockResolvedValue(null)
    await expect(service.create(input, 'user-1')).rejects.toThrow(NotFoundException)
  })

  it('met a jour un tarif', async () => {
    prisma.tariff.findUnique.mockResolvedValue({
      id: 'tariff-1',
      categoryId: 'cat-1',
      exerciseId: 'ex-1',
      pricePerM3: 1.5,
      sanitationRate: 0.1,
      fixedFee: 2,
    })
    prisma.tariff.update.mockResolvedValue({ id: 'tariff-1', pricePerM3: 2 })
    const result = await service.update('tariff-1', { pricePerM3: 2 }, 'user-1')
    expect(result.id).toBe('tariff-1')
    expect(prisma.auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ action: 'tariff.updated', entityId: 'tariff-1' }),
      }),
    )
  })

  it('supprime un tarif et journalise l action', async () => {
    prisma.tariff.findUnique.mockResolvedValue({
      id: 'tariff-1',
      categoryId: 'cat-1',
      exerciseId: 'ex-1',
      pricePerM3: 1.5,
      sanitationRate: 0.1,
      fixedFee: 2,
    })
    prisma.tariff.delete.mockResolvedValue({ id: 'tariff-1' })
    await service.remove('tariff-1', 'user-1')
    expect(prisma.tariff.delete).toHaveBeenCalledWith({ where: { id: 'tariff-1' } })
    expect(prisma.auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ action: 'tariff.deleted', entityId: 'tariff-1' }),
      }),
    )
  })
})
