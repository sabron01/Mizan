import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common'
import { z } from 'zod'
import { Prisma } from '@prisma/client'
import { PrismaService } from '../../prisma/prisma.service'
import { AuditService } from '../audit/audit.service'
import {
  billingPeriodSchema,
  updateBillingPeriodSchema,
} from './billing-periods.schemas'

type BillingPeriodInput = z.infer<typeof billingPeriodSchema>
type BillingPeriodUpdate = z.infer<typeof updateBillingPeriodSchema>

@Injectable()
export class BillingPeriodsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async list(params: { exerciseId?: string; q?: string; status?: string }) {
    const where: Prisma.BillingPeriodWhereInput = {
      ...(params.exerciseId ? { exerciseId: params.exerciseId } : {}),
      ...(params.status ? { status: params.status } : {}),
      ...(params.q
        ? {
            OR: [
              { code: { contains: params.q, mode: 'insensitive' } },
              { labelFr: { contains: params.q, mode: 'insensitive' } },
              { labelAr: { contains: params.q, mode: 'insensitive' } },
            ],
          }
        : {}),
    }
    const [data, total] = await this.prisma.$transaction([
      this.prisma.billingPeriod.findMany({
        where,
        include: { exercise: { select: { id: true, year: true, status: true } } },
        orderBy: { startDate: 'asc' },
      }),
      this.prisma.billingPeriod.count({ where }),
    ])
    return { data, total }
  }

  async get(id: string) {
    const period = await this.prisma.billingPeriod.findUnique({
      where: { id },
      include: { exercise: true },
    })
    if (!period) throw new NotFoundException({ code: 'NOT_FOUND', message: 'Période introuvable.' })
    return period
  }

  async create(input: BillingPeriodInput, actorId: string) {
    if (input.endDate <= input.startDate) {
      throw new ConflictException({
        code: 'INVALID_DATES',
        message: 'La date de fin doit être postérieure à la date de début.',
      })
    }
    const exercise = await this.prisma.exercise.findUnique({
      where: { id: input.exerciseId },
      select: { status: true },
    })
    if (exercise?.status !== 'open') {
      throw new ConflictException({
        code: 'EXERCISE_CLOSED',
        message: 'Une période ne peut être créée que dans un exercice ouvert.',
      })
    }
    const overlap = await this.prisma.billingPeriod.findFirst({
      where: {
        exerciseId: input.exerciseId,
        OR: [
          {
            startDate: { lte: input.endDate },
            endDate: { gte: input.startDate },
          },
        ],
      },
    })
    if (overlap) {
      throw new ConflictException({
        code: 'PERIOD_OVERLAP',
        message: 'Cette période chevauche une période existante.',
      })
    }
    const period = await this.prisma.billingPeriod.create({
      data: input,
      include: { exercise: { select: { id: true, year: true, status: true } } },
    })
    await this.audit.log({
      actorId,
      action: 'period.created',
      entityType: 'billing_period',
      entityId: period.id,
      after: input,
    })
    return period
  }

  async update(id: string, input: BillingPeriodUpdate, actorId: string) {
    const before = await this.get(id)
    if (before.status === 'closed') {
      throw new ConflictException({
        code: 'PERIOD_CLOSED',
        message: 'Une période clôturée ne peut pas être modifiée.',
      })
    }
    const startDate = input.startDate ?? before.startDate
    const endDate = input.endDate ?? before.endDate
    const exerciseId = input.exerciseId ?? before.exerciseId
    if (endDate <= startDate) {
      throw new ConflictException({
        code: 'INVALID_DATES',
        message: 'La date de fin doit être postérieure à la date de début.',
      })
    }
    const exercise = await this.prisma.exercise.findUnique({
      where: { id: exerciseId },
      select: { status: true },
    })
    if (exercise?.status !== 'open') {
      throw new ConflictException({
        code: 'EXERCISE_CLOSED',
        message: 'Une période ne peut être modifiée que dans un exercice ouvert.',
      })
    }
    const overlap = await this.prisma.billingPeriod.findFirst({
      where: {
        id: { not: id },
        exerciseId,
        startDate: { lte: endDate },
        endDate: { gte: startDate },
      },
      select: { id: true },
    })
    if (overlap) {
      throw new ConflictException({
        code: 'PERIOD_OVERLAP',
        message: 'Cette période chevauche une période existante.',
      })
    }
    const period = await this.prisma.billingPeriod.update({
      where: { id },
      data: input,
      include: { exercise: { select: { id: true, year: true, status: true } } },
    })
    await this.audit.log({
      actorId,
      action: 'period.updated',
      entityType: 'billing_period',
      entityId: id,
      before: this.periodSnapshot(before),
      after: input,
    })
    return period
  }

  async changeStatus(id: string, input: { status: 'open' | 'closed' }, actorId: string) {
    const before = await this.get(id)
    if (before.status === input.status) return before
    if (input.status === 'open' && before.exercise.status !== 'open') {
      throw new ConflictException({
        code: 'EXERCISE_CLOSED',
        message: 'Une période ne peut être ouverte que dans un exercice ouvert.',
      })
    }
    const period = await this.prisma.billingPeriod.update({
      where: { id },
      data: {
        status: input.status,
        ...(input.status === 'closed'
          ? { closedAt: new Date(), closedBy: actorId }
          : { closedAt: null, closedBy: null }),
      },
      include: { exercise: { select: { id: true, year: true, status: true } } },
    })
    await this.audit.log({
      actorId,
      action: 'period.status_changed',
      entityType: 'billing_period',
      entityId: id,
      before: { status: before.status },
      after: { status: input.status },
    })
    return period
  }

  async remove(id: string, actorId: string) {
    const period = await this.get(id)
    if (period.status === 'closed') {
      throw new ConflictException({
        code: 'PERIOD_CLOSED',
        message: 'Une période clôturée ne peut pas être supprimée.',
      })
    }
    const [readingCount, invoiceCount] = await Promise.all([
      this.prisma.reading.count({ where: { periodId: id, deletedAt: null } }),
      this.prisma.invoice.count({ where: { periodId: id, deletedAt: null } }),
    ])
    if (readingCount > 0 || invoiceCount > 0) {
      throw new ConflictException({
        code: 'PERIOD_HAS_DATA',
        message: 'Impossible de supprimer une période contenant des relevés ou des factures.',
      })
    }
    await this.prisma.billingPeriod.delete({ where: { id } })
    await this.audit.log({
      actorId,
      action: 'period.deleted',
      entityType: 'billing_period',
      entityId: id,
      before: this.periodSnapshot(period),
    })
  }

  private periodSnapshot(period: {
    code: string
    labelFr: string
    labelAr: string | null
    startDate: Date
    endDate: Date
    status: string
  }) {
    return {
      code: period.code,
      labelFr: period.labelFr,
      labelAr: period.labelAr,
      startDate: period.startDate,
      endDate: period.endDate,
      status: period.status,
    }
  }
}
