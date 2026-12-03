import { PrismaService } from '../../prisma/prisma.service'
import { AuditService } from '../audit/audit.service'
import { BackupsService } from './backups.service'

const table = () => ({ findMany: jest.fn().mockResolvedValue([]) })

const makePrisma = () => ({
  place: table(),
  meter: table(),
  meterCategory: table(),
  exercise: table(),
  billingPeriod: table(),
  tariff: table(),
  reading: table(),
  invoice: table(),
  invoiceLine: table(),
  sanitationRule: table(),
  sanitationAlert: table(),
  reconciliationFinding: table(),
  correspondenceTemplate: table(),
  auditLog: { create: jest.fn(), findMany: jest.fn().mockResolvedValue([]) },
})

describe('BackupsService', () => {
  let service: BackupsService
  let prisma: ReturnType<typeof makePrisma>
  let audit: AuditService

  beforeEach(() => {
    jest.clearAllMocks()
    prisma = makePrisma()
    prisma.auditLog.create.mockResolvedValue({})
    audit = new AuditService(prisma as unknown as PrismaService)
    service = new BackupsService(prisma as unknown as PrismaService, audit)
  })

  it('exporte un instantané avec les compteurs par table', async () => {
    prisma.meter.findMany.mockResolvedValue([{ id: 'meter-1' }, { id: 'meter-2' }])
    prisma.invoice.findMany.mockResolvedValue([{ id: 'invoice-1' }])

    const snapshot = await service.exportSnapshot('user-1')
    expect(snapshot.version).toBe('1.0')
    expect(snapshot.counts.meters).toBe(2)
    expect(snapshot.counts.invoices).toBe(1)
    expect(snapshot.data.meters).toHaveLength(2)
    expect(prisma.auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ action: 'backup.exported', entityType: 'backup' }),
      }),
    )
  })

  it('valide un instantané cohérent', () => {
    const result = service.validate({
      version: '1.0',
      generatedAt: new Date().toISOString(),
      counts: { meters: 1 },
      data: { meters: [{ id: 'meter-1' }] },
    })
    expect(result.valid).toBe(true)
    expect(result.errors).toHaveLength(0)
  })

  it('signale un écart entre compteurs déclarés et lignes', () => {
    const result = service.validate({
      version: '1.0',
      generatedAt: new Date().toISOString(),
      counts: { meters: 5 },
      data: { meters: [{ id: 'meter-1' }] },
    })
    expect(result.valid).toBe(false)
    expect(result.errors?.[0]?.field).toBe('counts.meters')
  })

  it('rejette un format invalide', () => {
    const result = service.validate({ foo: 'bar' })
    expect(result.valid).toBe(false)
    expect(result.errors.length).toBeGreaterThan(0)
  })

  it('liste les exports récents', async () => {
    prisma.auditLog.findMany.mockResolvedValue([{ id: 'log-1' }])
    const result = await service.list()
    expect(result).toHaveLength(1)
    expect(prisma.auditLog.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { action: 'backup.exported' } }),
    )
  })
})
