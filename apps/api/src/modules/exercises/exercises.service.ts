import { ConflictException, Injectable, NotFoundException } from '@nestjs/common'
import { z } from 'zod'
import { Prisma } from '@prisma/client'
import { PrismaService } from '../../prisma/prisma.service'
import { AuditService } from '../audit/audit.service'
import { createExerciseSchema } from './exercises.schemas'

type CreateExerciseInput = z.infer<typeof createExerciseSchema>

@Injectable()
export class ExercisesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async list(params: { status?: 'open' | 'closed' } = {}) {
    const where: Prisma.ExerciseWhereInput = {
      ...(params.status ? { status: params.status } : {}),
    }
    return this.prisma.exercise.findMany({
      where,
      orderBy: { year: 'desc' },
      include: { periods: { orderBy: { startDate: 'asc' } } },
    })
  }

  async get(id: string) {
    const exercise = await this.prisma.exercise.findUnique({
      where: { id },
      include: { periods: { orderBy: { startDate: 'asc' } }, tariffs: true },
    })
    if (!exercise) throw new NotFoundException({ code: 'NOT_FOUND', message: 'Exercice introuvable.' })
    return exercise
  }

  async create(input: CreateExerciseInput, actorId: string) {
    const existing = await this.prisma.exercise.findUnique({ where: { year: input.year } })
    if (existing) {
      throw new ConflictException({
        code: 'EXERCISE_EXISTS',
        message: 'Un exercice existe déjà pour cette année.',
      })
    }
    const exercise = await this.prisma.exercise.create({
      data: { year: input.year, label: input.label, status: 'open' },
    })
    await this.audit.log({
      actorId,
      action: 'exercise.created',
      entityType: 'exercise',
      entityId: exercise.id,
      after: input,
    })
    return exercise
  }

  async close(id: string, actorId: string) {
    const exercise = await this.get(id)
    if (exercise.status === 'closed') {
      throw new ConflictException({
        code: 'EXERCISE_ALREADY_CLOSED',
        message: 'Cet exercice est déjà clôturé.',
      })
    }
    const updated = await this.prisma.exercise.update({
      where: { id },
      data: { status: 'closed', closedAt: new Date(), closedBy: actorId },
    })
    await this.audit.log({
      actorId,
      action: 'exercise.closed',
      entityType: 'exercise',
      entityId: id,
      before: { status: exercise.status },
      after: { status: 'closed', closedAt: updated.closedAt },
    })
    return updated
  }

  async reopen(id: string, actorId: string) {
    const exercise = await this.get(id)
    if (exercise.status === 'open') {
      throw new ConflictException({
        code: 'EXERCISE_ALREADY_OPEN',
        message: 'Cet exercice est déjà ouvert.',
      })
    }
    const updated = await this.prisma.exercise.update({
      where: { id },
      data: { status: 'open', closedAt: null, closedBy: null },
    })
    await this.audit.log({
      actorId,
      action: 'exercise.reopened',
      entityType: 'exercise',
      entityId: id,
      before: { status: exercise.status },
      after: { status: 'open' },
    })
    return updated
  }
}
