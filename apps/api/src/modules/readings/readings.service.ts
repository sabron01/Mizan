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
import {
  readingSchema,
  updateReadingSchema,
} from './readings.schemas'

type ReadingInput = z.infer<typeof readingSchema>
type ReadingUpdate = z.infer<typeof updateReadingSchema>

@Injectable()
export class ReadingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async list(params: {
    meterId?: string
    periodId?: string
    q?: string
    page?: number
    pageSize?: number
  }) {
    const where: Prisma.ReadingWhereInput = {
      ...(params.meterId ? { meterId: params.meterId } : {}),
      ...(params.periodId ? { periodId: params.periodId } : {}),
      ...(params.q
        ? {
            OR: [
              { notes: { contains: params.q, mode: 'insensitive' } },
              { meter: { code: { contains: params.q, mode: 'insensitive' } } },
            ],
          }
        : {}),
      deletedAt: null,
    }
    const page = params.page ?? 1
    const pageSize = params.pageSize ?? 20
    const [data, total] = await this.prisma.$transaction([
      this.prisma.reading.findMany({
        where,
        include: {
          meter: {
            select: {
              id: true,
              code: true,
              sonedeNumber: true,
              place: { select: { code: true, nameFr: true, nameAr: true } },
            },
          },
          period: { select: { id: true, code: true, labelFr: true, labelAr: true } },
          agent: { select: { id: true, firstName: true, lastName: true } },
        },
        orderBy: { readingDate: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.reading.count({ where }),
    ])
    return { data, total }
  }

  async get(id: string) {
    const reading = await this.prisma.reading.findFirst({
      where: { id, deletedAt: null },
      include: {
        meter: { select: { id: true, code: true, sonedeNumber: true, place: true } },
        period: true,
        agent: { select: { id: true, firstName: true, lastName: true } },
      },
    })
    if (!reading) throw new NotFoundException({ code: 'NOT_FOUND', message: 'Relevé introuvable.' })
    return reading
  }

  async create(input: ReadingInput, actorId: string) {
    const meter = await this.prisma.meter.findUnique({
      where: { id: input.meterId, deletedAt: null },
    })
    if (!meter) throw new NotFoundException({ code: 'METER_NOT_FOUND', message: 'Compteur introuvable.' })
    if (input.periodId) await this.ensureOpenPeriod(input.periodId, input.readingDate)

    let quantity: number | null = null
    if (input.source === 'estimated') {
      if (input.quantity === null || input.quantity === undefined || input.quantity < 0) {
        throw new BadRequestException({ code: 'ESTIMATED_QUANTITY_REQUIRED', message: 'La quantité estimée est obligatoire.' })
      }
      quantity = input.quantity
    } else {
      if (input.previousIndex == null || input.currentIndex == null) {
        throw new BadRequestException({ code: 'REAL_INDEX_REQUIRED', message: 'Les deux index réels sont obligatoires.' })
      }
      if (input.previousIndex < 0 || input.currentIndex < 0) {
        throw new BadRequestException({ code: 'INDEX_MUST_BE_NON_NEGATIVE', message: 'Les index ne peuvent pas être négatifs.' })
      }
      quantity = Number(input.currentIndex) - Number(input.previousIndex)
      if (quantity < 0) {
        throw new BadRequestException({ code: 'INCONSISTENT_INDEX', message: "L'index courant doit être supérieur ou égal à l'index précédent." })
      }
    }

    const existing = await this.prisma.reading.findFirst({
      where: {
        meterId: input.meterId,
        readingDate: input.readingDate,
        deletedAt: null,
      },
    })
    if (existing) {
      throw new ConflictException({
        code: 'DUPLICATE_READING',
        message: 'Un relevé existe déjà pour ce compteur à cette date.',
      })
    }

    const lastReading = await this.prisma.reading.findFirst({
      where: { meterId: input.meterId, deletedAt: null },
      orderBy: { readingDate: 'desc' },
    })
    if (
      lastReading &&
      lastReading.currentIndex !== null &&
      input.previousIndex !== null &&
      input.previousIndex !== undefined &&
      Number(input.previousIndex) < Number(lastReading.currentIndex)
    ) {
      throw new BadRequestException({
        code: 'INDEX_REGRESSION',
        message: `L'index précédent (${input.previousIndex}) est inférieur au dernier index relevé (${lastReading.currentIndex}).`,
      })
    }

    const reading = await this.prisma.reading.create({
      data: {
        meterId: input.meterId,
        periodId: input.periodId ?? null,
        readingDate: input.readingDate,
        previousIndex: input.previousIndex ?? null,
        currentIndex: input.currentIndex ?? null,
        quantity,
        source: input.source,
        agentId: input.agentId ?? null,
        notes: input.notes ?? null,
      },
      include: {
        meter: { select: { id: true, code: true, sonedeNumber: true } },
        agent: { select: { id: true, firstName: true, lastName: true } },
      },
    })
    await this.audit.log({
      actorId,
      action: 'reading.created',
      entityType: 'reading',
      entityId: reading.id,
      after: input,
    })
    return reading
  }

  async update(id: string, input: ReadingUpdate, actorId: string) {
    const before = await this.prisma.reading.findFirst({
      where: { id, deletedAt: null },
      include: { meter: true },
    })
    if (!before) throw new NotFoundException({ code: 'NOT_FOUND', message: 'Relevé introuvable.' })

    const periodId = input.periodId === undefined ? before.periodId : input.periodId
    const readingDate = input.readingDate ?? before.readingDate
    if (periodId) await this.ensureOpenPeriod(periodId, readingDate)

    const nextSource = input.source ?? before.source
    const prev = input.previousIndex !== undefined ? input.previousIndex : before.previousIndex
    const curr = input.currentIndex !== undefined ? input.currentIndex : before.currentIndex
    let quantity: number | null | undefined
    if (nextSource === 'estimated') {
      if (input.quantity === undefined && before.source !== 'estimated') {
        throw new BadRequestException({ code: 'ESTIMATED_QUANTITY_REQUIRED', message: 'La quantité estimée est obligatoire.' })
      }
      quantity = input.quantity !== undefined ? input.quantity : (before.quantity == null ? null : Number(before.quantity))
      if (quantity == null || quantity < 0) throw new BadRequestException({ code: 'ESTIMATED_QUANTITY_REQUIRED', message: 'La quantité estimée est obligatoire.' })
      if (input.previousIndex !== undefined || input.currentIndex !== undefined) {
        throw new BadRequestException({ code: 'ESTIMATED_READING_HAS_NO_REAL_INDEX', message: 'Un relevé estimé ne comporte pas d’index réel.' })
      }
    } else if (input.quantity !== undefined) {
      throw new BadRequestException({ code: 'REAL_QUANTITY_IS_DERIVED', message: 'La quantité d’un relevé réel est calculée à partir des index.' })
    } else if (input.source !== undefined || input.previousIndex !== undefined || input.currentIndex !== undefined) {
      if (prev == null || curr == null) throw new BadRequestException({ code: 'REAL_INDEX_REQUIRED', message: 'Les deux index réels sont obligatoires.' })
      if (Number(prev) < 0 || Number(curr) < 0) throw new BadRequestException({ code: 'INDEX_MUST_BE_NON_NEGATIVE', message: 'Les index ne peuvent pas être négatifs.' })
      quantity = Number(curr) - Number(prev)
      if (quantity < 0) throw new BadRequestException({ code: 'INCONSISTENT_INDEX', message: "L'index courant doit être supérieur ou égal à l'index précédent." })
    }

    const reading = await this.prisma.reading.update({
      where: { id },
      data: {
        ...(input.periodId !== undefined ? { periodId: input.periodId } : {}),
        ...(input.readingDate !== undefined ? { readingDate: input.readingDate } : {}),
        ...(input.source === 'estimated' ? { previousIndex: null, currentIndex: null } : {}),
        ...(input.previousIndex !== undefined ? { previousIndex: input.previousIndex } : {}),
        ...(input.currentIndex !== undefined ? { currentIndex: input.currentIndex } : {}),
        ...(quantity !== undefined ? { quantity } : {}),
        ...(input.source !== undefined ? { source: input.source } : {}),
        ...(input.agentId !== undefined ? { agentId: input.agentId } : {}),
        ...(input.notes !== undefined ? { notes: input.notes } : {}),
      },
      include: {
        meter: { select: { id: true, code: true, sonedeNumber: true } },
        agent: { select: { id: true, firstName: true, lastName: true } },
      },
    })
    await this.audit.log({
      actorId,
      action: 'reading.updated',
      entityType: 'reading',
      entityId: id,
      before: this.readingSnapshot(before),
      after: input,
    })
    return reading
  }

  async remove(id: string, actorId: string) {
    const reading = await this.prisma.reading.findFirst({
      where: { id, deletedAt: null },
      include: { meter: true },
    })
    if (!reading) throw new NotFoundException({ code: 'NOT_FOUND', message: 'Relevé introuvable.' })
    await this.prisma.reading.update({
      where: { id },
      data: { deletedAt: new Date() },
    })
    await this.audit.log({
      actorId,
      action: 'reading.deleted',
      entityType: 'reading',
      entityId: id,
      before: this.readingSnapshot(reading),
    })
  }

  async getInconsistencies(meterId: string) {
    const readings = await this.prisma.reading.findMany({
      where: { meterId, deletedAt: null },
      orderBy: { readingDate: 'asc' },
      include: { meter: { select: { code: true } } },
    })

    const inconsistencies: Array<{
      id: string
      readingDate: string
      previousIndex: number | null
      currentIndex: number | null
      issue: string
      severity: 'error' | 'warning'
    }> = []

    let lastCurrentIndex: number | null = null

    for (const reading of readings) {
      const prev = reading.previousIndex ?? null
      const curr = reading.currentIndex ?? null

      if (prev !== null && curr !== null && Number(curr) < Number(prev)) {
        inconsistencies.push({
          id: reading.id,
          readingDate: reading.readingDate.toISOString(),
          previousIndex: Number(prev),
          currentIndex: Number(curr),
          issue: 'Index décroissant : quantité négative.',
          severity: 'error',
        })
      }

      if (lastCurrentIndex !== null && prev !== null && Number(prev) < lastCurrentIndex) {
        inconsistencies.push({
          id: reading.id,
          readingDate: reading.readingDate.toISOString(),
          previousIndex: Number(prev),
          currentIndex: curr ? Number(curr) : null,
          issue: `Index précédent inférieur au dernier index relevé (${lastCurrentIndex}).`,
          severity: 'warning',
        })
      }

      if (prev !== null && curr !== null && Number(curr) === Number(prev)) {
        inconsistencies.push({
          id: reading.id,
          readingDate: reading.readingDate.toISOString(),
          previousIndex: Number(prev),
          currentIndex: Number(curr),
          issue: 'Quantité nulle : index identique au relevé précédent.',
          severity: 'warning',
        })
      }

      if (curr !== null) lastCurrentIndex = Number(curr)
    }

    return inconsistencies
  }

  private async ensureOpenPeriod(periodId: string, readingDate: Date) {
    const period = await this.prisma.billingPeriod.findUnique({ where: { id: periodId } })
    if (!period) {
      throw new NotFoundException({ code: 'PERIOD_NOT_FOUND', message: 'Période introuvable.' })
    }
    if (period.status !== 'open') {
      throw new ConflictException({
        code: 'PERIOD_CLOSED',
        message: 'Un relevé ne peut être rattaché qu’à une période ouverte.',
      })
    }
    if (readingDate < period.startDate || readingDate > period.endDate) {
      throw new BadRequestException({
        code: 'READING_OUTSIDE_PERIOD',
        message: 'La date du relevé doit être comprise dans la période sélectionnée.',
      })
    }
  }

  private readingSnapshot(reading: {
    meterId: string
    periodId: string | null
    readingDate: Date
    previousIndex: Prisma.Decimal | null
    currentIndex: Prisma.Decimal | null
    quantity: Prisma.Decimal | null
    source: string
    agentId: string | null
    notes: string | null
  }) {
    return {
      meterId: reading.meterId,
      periodId: reading.periodId,
      readingDate: reading.readingDate,
      previousIndex: reading.previousIndex?.toString() ?? null,
      currentIndex: reading.currentIndex?.toString() ?? null,
      quantity: reading.quantity?.toString() ?? null,
      source: reading.source,
      agentId: reading.agentId,
      notes: reading.notes,
    }
  }
}
