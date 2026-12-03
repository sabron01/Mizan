import { ConflictException, NotFoundException } from '@nestjs/common'
import { z } from 'zod'
import { PrismaService } from '../../prisma/prisma.service'
import { AuditService } from '../audit/audit.service'
import { ExercisesService } from './exercises.service'
import { createExerciseSchema } from './exercises.schemas'

type CreateExerciseInput = z.infer<typeof createExerciseSchema>

const makePrisma = () => ({
  exercise: {
    findMany: jest.fn(),
    findUnique: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
  },
  auditLog: { create: jest.fn() },
  $transaction: jest.fn(),
})

describe('ExercisesService', () => {
  let service: ExercisesService
  let prisma: ReturnType<typeof makePrisma>
  let audit: AuditService

  beforeEach(() => {
    jest.clearAllMocks()
    prisma = makePrisma() as any
    audit = new AuditService(prisma as unknown as PrismaService)
    service = new ExercisesService(prisma as unknown as PrismaService, audit)
  })

  describe('list', () => {
    it('retourne les exercices tries par annee', async () => {
      jest.mocked(prisma.exercise.findMany).mockResolvedValue([{ id: 'ex-2026', year: 2026 }] as any)
      const result = await service.list()
      expect(result).toHaveLength(1)
      expect(prisma.exercise.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ orderBy: { year: 'desc' } }),
      )
    })
  })

  describe('create', () => {
    const input = { year: 2026, label: 'Exercice 2026' } as CreateExerciseInput

    it('cree un exercice ouvert', async () => {
      jest.mocked(prisma.exercise.findUnique).mockResolvedValue(null)
      jest.mocked(prisma.exercise.create).mockResolvedValue({ id: 'ex-2026', ...input, status: 'open' } as any)
      jest.mocked(prisma.auditLog.create).mockResolvedValue({})

      const result = await service.create(input, 'user-1')
      expect(result.id).toBe('ex-2026')
      expect(prisma.exercise.create).toHaveBeenCalledWith(
        expect.objectContaining({ data: expect.objectContaining({ year: 2026, status: 'open' }) }),
      )
      expect(prisma.auditLog.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ action: 'exercise.created', entityId: 'ex-2026' }),
        }),
      )
    })

    it('refuse un doublon d annee', async () => {
      jest.mocked(prisma.exercise.findUnique).mockResolvedValue({ id: 'ex-2026' } as any)
      await expect(service.create(input, 'user-1')).rejects.toThrow(ConflictException)
    })
  })

  describe('close', () => {
    it('cloture un exercice ouvert', async () => {
      jest.mocked(prisma.exercise.findUnique).mockResolvedValue({ id: 'ex-2026', status: 'open' } as any)
      jest.mocked(prisma.exercise.update).mockResolvedValue({
        id: 'ex-2026',
        status: 'closed',
        closedAt: new Date(),
      } as any)
      jest.mocked(prisma.auditLog.create).mockResolvedValue({})

      const result = await service.close('ex-2026', 'user-1')
      expect(result.status).toBe('closed')
      expect(prisma.exercise.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ status: 'closed', closedBy: 'user-1' }),
        }),
      )
    })

    it('refuse de cloturer un exercice deja cloture', async () => {
      jest.mocked(prisma.exercise.findUnique).mockResolvedValue({ id: 'ex-2026', status: 'closed' } as any)
      await expect(service.close('ex-2026', 'user-1')).rejects.toThrow(ConflictException)
    })

    it('leve 404 si l exercice est introuvable', async () => {
      jest.mocked(prisma.exercise.findUnique).mockResolvedValue(null)
      await expect(service.close('ex-404', 'user-1')).rejects.toThrow(NotFoundException)
    })
  })

  describe('reopen', () => {
    it('reouvre un exercice cloture', async () => {
      jest.mocked(prisma.exercise.findUnique).mockResolvedValue({ id: 'ex-2026', status: 'closed' } as any)
      jest.mocked(prisma.exercise.update).mockResolvedValue({ id: 'ex-2026', status: 'open' } as any)
      jest.mocked(prisma.auditLog.create).mockResolvedValue({})

      const result = await service.reopen('ex-2026', 'user-1')
      expect(result.status).toBe('open')
      expect(prisma.exercise.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: { status: 'open', closedAt: null, closedBy: null },
        }),
      )
    })

    it('refuse de reouvrir un exercice deja ouvert', async () => {
      jest.mocked(prisma.exercise.findUnique).mockResolvedValue({ id: 'ex-2026', status: 'open' } as any)
      await expect(service.reopen('ex-2026', 'user-1')).rejects.toThrow(ConflictException)
    })
  })
})
