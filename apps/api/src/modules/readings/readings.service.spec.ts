import { PrismaService } from '../../prisma/prisma.service'
import { AuditService } from '../audit/audit.service'
import { ReadingsService } from './readings.service'

const makePrisma = () => ({
  meter: { findUnique: jest.fn() },
  billingPeriod: { findUnique: jest.fn() },
  reading: { findFirst: jest.fn(), create: jest.fn(), update: jest.fn() },
  auditLog: { create: jest.fn() },
})

describe('ReadingsService SONEDE modes and period validation', () => {
  let service: ReadingsService
  let prisma: ReturnType<typeof makePrisma>

  beforeEach(() => {
    prisma = makePrisma()
    const audit = new AuditService(prisma as unknown as PrismaService)
    service = new ReadingsService(prisma as unknown as PrismaService, audit)
    jest.mocked(prisma.meter.findUnique).mockResolvedValue({ id: 'meter-1' } as any)
  })

  const input = {
    meterId: 'meter-1',
    periodId: 'period-1',
    readingDate: new Date('2026-01-15T00:00:00.000Z'),
    previousIndex: 10,
    currentIndex: 12,
    source: 'field' as const,
  }

  it('rejects a closed period', async () => {
    jest.mocked(prisma.billingPeriod.findUnique).mockResolvedValue({
      id: 'period-1',
      status: 'closed',
      startDate: new Date('2026-01-01T00:00:00.000Z'),
      endDate: new Date('2026-01-31T00:00:00.000Z'),
    } as any)
    await expect(service.create(input, 'user-1')).rejects.toMatchObject({
      response: { code: 'PERIOD_CLOSED' },
    })
  })

  it('rejects a reading dated outside its period', async () => {
    jest.mocked(prisma.billingPeriod.findUnique).mockResolvedValue({
      id: 'period-1',
      status: 'open',
      startDate: new Date('2026-02-01T00:00:00.000Z'),
      endDate: new Date('2026-02-28T00:00:00.000Z'),
    } as any)
    await expect(service.create(input, 'user-1')).rejects.toMatchObject({
      response: { code: 'READING_OUTSIDE_PERIOD' },
    })
  })

  it('stores an estimated quantity without inventing real indexes', async () => {
    jest.mocked(prisma.reading.findFirst).mockResolvedValue(null)
    jest.mocked(prisma.reading.create).mockResolvedValue({
      id: 'reading-estimated',
      meterId: 'meter-1',
      previousIndex: null,
      currentIndex: null,
      quantity: 4.25,
      source: 'estimated',
    } as any)
    jest.mocked(prisma.auditLog.create).mockResolvedValue({} as any)

    await service.create({
      ...input,
      periodId: null,
      source: 'estimated',
      previousIndex: null,
      currentIndex: null,
      quantity: 4.25,
    } as any, 'user-1')

    expect(prisma.reading.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({
        previousIndex: null,
        currentIndex: null,
        quantity: 4.25,
        source: 'estimated',
      }),
    }))
  })

  it('rejects estimated readings without a quantity', async () => {
    await expect(service.create({
      ...input,
      periodId: null,
      source: 'estimated',
      previousIndex: null,
      currentIndex: null,
      quantity: null,
    } as any, 'user-1')).rejects.toMatchObject({
      response: { code: 'ESTIMATED_QUANTITY_REQUIRED' },
    })
  })

  it('rejects real readings without both indexes', async () => {
    await expect(service.create({
      ...input,
      periodId: null,
      previousIndex: null,
      currentIndex: null,
    } as any, 'user-1')).rejects.toMatchObject({
      response: { code: 'REAL_INDEX_REQUIRED' },
    })
  })
})
