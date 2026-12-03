import { ConflictException, Injectable, NotFoundException } from '@nestjs/common'
import { z } from 'zod'
import { Prisma } from '@prisma/client'
import { PrismaService } from '../../prisma/prisma.service'
import { AuditService } from '../audit/audit.service'
import {
  createTariffSchema,
  updateTariffSchema,
  listTariffsSchema,
} from './tariffs.schemas'

type CreateTariffInput = z.infer<typeof createTariffSchema>
type UpdateTariffInput = z.infer<typeof updateTariffSchema>
type ListTariffsParams = z.infer<typeof listTariffsSchema>

@Injectable()
export class TariffsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async list(params: ListTariffsParams) {
    return this.prisma.tariff.findMany({
      where: {
        ...(params.categoryId ? { categoryId: params.categoryId } : {}),
        ...(params.exerciseId ? { exerciseId: params.exerciseId } : {}),
      },
      include: {
        category: { select: { id: true, code: true, labelFr: true, labelAr: true } },
        exercise: { select: { id: true, year: true, label: true } },
      },
      orderBy: [{ validFrom: 'desc' }, { categoryId: 'asc' }],
    })
  }

  async get(id: string) {
    const tariff = await this.prisma.tariff.findUnique({
      where: { id },
      include: {
        category: { select: { id: true, code: true, labelFr: true, labelAr: true } },
        exercise: { select: { id: true, year: true, label: true } },
      },
    })
    if (!tariff) throw new NotFoundException({ code: 'NOT_FOUND', message: 'Tarif introuvable.' })
    return tariff
  }

  async create(input: CreateTariffInput, actorId: string) {
    const [category, exercise] = await Promise.all([
      this.prisma.meterCategory.findUnique({ where: { id: input.categoryId } }),
      this.prisma.exercise.findUnique({ where: { id: input.exerciseId } }),
    ])
    if (!category) throw new NotFoundException({ code: 'CATEGORY_NOT_FOUND', message: 'Catégorie introuvable.' })
    if (!exercise) throw new NotFoundException({ code: 'EXERCISE_NOT_FOUND', message: 'Exercice introuvable.' })

    const duplicate = await this.prisma.tariff.findFirst({
      where: {
        categoryId: input.categoryId,
        exerciseId: input.exerciseId,
        validFrom: input.validFrom,
      },
    })
    if (duplicate) {
      throw new ConflictException({
        code: 'TARIFF_EXISTS',
        message: 'Un tarif existe déjà pour cette catégorie, cet exercice et cette date.',
      })
    }

    const tariff = await this.prisma.tariff.create({
      data: {
        categoryId: input.categoryId,
        exerciseId: input.exerciseId,
        pricePerM3: new Prisma.Decimal(String(input.pricePerM3)),
        sanitationRate: new Prisma.Decimal(String(input.sanitationRate)),
        fixedFee: new Prisma.Decimal(String(input.fixedFee ?? 0)),
        validFrom: input.validFrom,
        validTo: input.validTo ?? null,
      },
      include: {
        category: { select: { id: true, code: true, labelFr: true, labelAr: true } },
        exercise: { select: { id: true, year: true, label: true } },
      },
    })

    await this.audit.log({
      actorId,
      action: 'tariff.created',
      entityType: 'tariff',
      entityId: tariff.id,
      after: {
        categoryId: input.categoryId,
        exerciseId: input.exerciseId,
        pricePerM3: input.pricePerM3,
        sanitationRate: input.sanitationRate,
        fixedFee: input.fixedFee ?? 0,
      },
    })

    return tariff
  }

  async update(id: string, input: UpdateTariffInput, actorId: string) {
    const before = await this.get(id)

    const tariff = await this.prisma.tariff.update({
      where: { id },
      data: {
        ...(input.categoryId !== undefined ? { categoryId: input.categoryId } : {}),
        ...(input.exerciseId !== undefined ? { exerciseId: input.exerciseId } : {}),
        ...(input.pricePerM3 !== undefined
          ? { pricePerM3: new Prisma.Decimal(String(input.pricePerM3)) }
          : {}),
        ...(input.sanitationRate !== undefined
          ? { sanitationRate: new Prisma.Decimal(String(input.sanitationRate)) }
          : {}),
        ...(input.fixedFee !== undefined
          ? { fixedFee: new Prisma.Decimal(String(input.fixedFee)) }
          : {}),
        ...(input.validFrom !== undefined ? { validFrom: input.validFrom } : {}),
        ...(input.validTo !== undefined ? { validTo: input.validTo } : {}),
      },
      include: {
        category: { select: { id: true, code: true, labelFr: true, labelAr: true } },
        exercise: { select: { id: true, year: true, label: true } },
      },
    })

    await this.audit.log({
      actorId,
      action: 'tariff.updated',
      entityType: 'tariff',
      entityId: id,
      before: {
        pricePerM3: before.pricePerM3.toString(),
        sanitationRate: before.sanitationRate.toString(),
        fixedFee: before.fixedFee.toString(),
      },
      after: input,
    })

    return tariff
  }

  async remove(id: string, actorId: string) {
    const before = await this.get(id)
    await this.prisma.tariff.delete({ where: { id } })
    await this.audit.log({
      actorId,
      action: 'tariff.deleted',
      entityType: 'tariff',
      entityId: id,
      before: {
        categoryId: before.categoryId,
        exerciseId: before.exerciseId,
        pricePerM3: before.pricePerM3.toString(),
        sanitationRate: before.sanitationRate.toString(),
        fixedFee: before.fixedFee.toString(),
      },
    })
  }
}
