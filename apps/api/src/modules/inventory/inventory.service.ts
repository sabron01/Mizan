import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common'
import { Prisma } from '@prisma/client'
import { PrismaService } from '../../prisma/prisma.service'
import { AuditService } from '../audit/audit.service'

const placeInclude = {
  category: true,
  _count: { select: { meters: { where: { deletedAt: null } } } },
} satisfies Prisma.PlaceInclude
const meterInclude = {
  place: { include: { category: true } },
  statusHistory: { orderBy: { changedAt: 'desc' as const }, take: 10 },
} satisfies Prisma.MeterInclude
type PlaceData = {
  code: string
  nameFr: string
  nameAr?: string | null
  categoryId: string
  addressFr?: string | null
  addressAr?: string | null
  administration?: string | null
  district?: string | null
  notes?: string | null
}
type MeterData = {
  code: string
  sonedeNumber?: string | null
  placeId: string
  status?: 'active' | 'stopped' | 'cancelled'
  installedAt?: Date | null
  cancelledAt?: Date | null
  latitude?: number | null
  longitude?: number | null
  locationVerified?: boolean
  notes?: string | null
}

@Injectable()
export class InventoryService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async categories() {
    return this.prisma.meterCategory.findMany({
      where: { isActive: true },
      orderBy: { code: 'asc' },
    })
  }

  async listPlaces(params: { page: number; pageSize: number; q?: string; categoryId?: string }) {
    const where: Prisma.PlaceWhereInput = {
      deletedAt: null,
      ...(params.categoryId ? { categoryId: params.categoryId } : {}),
      ...(params.q
        ? {
            OR: [
              { code: { contains: params.q, mode: 'insensitive' } },
              { nameFr: { contains: params.q, mode: 'insensitive' } },
              { nameAr: { contains: params.q, mode: 'insensitive' } },
              { district: { contains: params.q, mode: 'insensitive' } },
            ],
          }
        : {}),
    }
    const [data, total] = await this.prisma.$transaction([
      this.prisma.place.findMany({
        where,
        include: placeInclude,
        orderBy: { code: 'asc' },
        skip: (params.page - 1) * params.pageSize,
        take: params.pageSize,
      }),
      this.prisma.place.count({ where }),
    ])
    return this.paginated(data, total, params.page, params.pageSize)
  }

  async getPlace(id: string) {
    const place = await this.prisma.place.findFirst({
      where: { id, deletedAt: null },
      include: {
        ...placeInclude,
        meters: { where: { deletedAt: null }, orderBy: { code: 'asc' } },
      },
    })
    if (!place) throw this.notFound('Lieu introuvable.')
    return place
  }

  async listPlaceMeters(id: string) {
    await this.getPlace(id)
    return this.prisma.meter.findMany({
      where: { placeId: id, deletedAt: null },
      include: meterInclude,
      orderBy: { code: 'asc' },
    })
  }

  async createPlace(input: PlaceData, actorId: string) {
    await this.ensureCategory(input.categoryId)
    try {
      const place = await this.prisma.place.create({ data: input, include: placeInclude })
      await this.audit.log({
        actorId,
        action: 'place.created',
        entityType: 'place',
        entityId: place.id,
        after: input,
      })
      return place
    } catch (error) {
      this.rethrowUnique(error, 'Le code du lieu existe déjà.')
    }
  }

  async updatePlace(id: string, input: Partial<PlaceData>, actorId: string) {
    const before = await this.getPlace(id)
    if (input.categoryId) await this.ensureCategory(input.categoryId)
    try {
      const place = await this.prisma.place.update({
        where: { id },
        data: input,
        include: placeInclude,
      })
      await this.audit.log({
        actorId,
        action: 'place.updated',
        entityType: 'place',
        entityId: id,
        before: this.placeSnapshot(before),
        after: input,
      })
      return place
    } catch (error) {
      this.rethrowUnique(error, 'Le code du lieu existe déjà.')
    }
  }

  async removePlace(id: string, actorId: string) {
    const place = await this.getPlace(id)
    if (place.meters.length)
      throw new ConflictException({
        code: 'PLACE_HAS_METERS',
        message: 'Déplacez ou supprimez les compteurs avant de supprimer ce lieu.',
      })
    await this.prisma.place.update({ where: { id }, data: { deletedAt: new Date() } })
    await this.audit.log({
      actorId,
      action: 'place.deleted',
      entityType: 'place',
      entityId: id,
      before: this.placeSnapshot(place),
    })
  }

  async listMeters(params: {
    page: number
    pageSize: number
    q?: string
    status?: 'active' | 'stopped' | 'cancelled'
    placeId?: string
    categoryId?: string
  }) {
    const where: Prisma.MeterWhereInput = {
      deletedAt: null,
      ...(params.status ? { status: params.status } : {}),
      ...(params.placeId ? { placeId: params.placeId } : {}),
      ...(params.categoryId ? { place: { categoryId: params.categoryId } } : {}),
      ...(params.q
        ? {
            OR: [
              { code: { contains: params.q, mode: 'insensitive' } },
              { sonedeNumber: { contains: params.q, mode: 'insensitive' } },
              {
                place: {
                  OR: [
                    { code: { contains: params.q, mode: 'insensitive' } },
                    { nameFr: { contains: params.q, mode: 'insensitive' } },
                    { nameAr: { contains: params.q, mode: 'insensitive' } },
                  ],
                },
              },
            ],
          }
        : {}),
    }
    const [data, total] = await this.prisma.$transaction([
      this.prisma.meter.findMany({
        where,
        include: meterInclude,
        orderBy: { code: 'asc' },
        skip: (params.page - 1) * params.pageSize,
        take: params.pageSize,
      }),
      this.prisma.meter.count({ where }),
    ])
    return this.paginated(data, total, params.page, params.pageSize)
  }

  async getMeter(id: string) {
    const meter = await this.prisma.meter.findFirst({
      where: { id, deletedAt: null },
      include: meterInclude,
    })
    if (!meter) throw this.notFound('Compteur introuvable.')
    return meter
  }

  async getMeterSheet(id: string) {
    const meter = await this.prisma.meter.findFirst({
      where: { id, deletedAt: null },
      include: {
        place: { include: { category: true } },
        statusHistory: { orderBy: { changedAt: 'desc' } },
        assignmentHistory: {
          include: {
            fromPlace: { select: { id: true, code: true, nameFr: true, nameAr: true } },
            toPlace: { select: { id: true, code: true, nameFr: true, nameAr: true } },
          },
          orderBy: { changedAt: 'desc' },
        },
      },
    })
    if (!meter) throw this.notFound('Compteur introuvable.')
    const changedByIds = [
      ...new Set([
        ...meter.statusHistory.flatMap((entry) => entry.changedBy ?? []),
        ...meter.assignmentHistory.flatMap((entry) => entry.changedBy ?? []),
      ]),
    ]
    const [readings, invoices, actors] = await Promise.all([
      this.prisma.reading.aggregate({
        where: { meterId: id, deletedAt: null },
        _count: { _all: true },
        _sum: { quantity: true },
      }),
      this.prisma.invoice.aggregate({
        where: { meterId: id, deletedAt: null },
        _count: { _all: true },
        _sum: { quantityM3: true, totalAmount: true, paidAmount: true },
      }),
      this.prisma.user.findMany({
        where: { id: { in: changedByIds } },
        select: { id: true, firstName: true, lastName: true },
      }),
    ])
    const actorNames = new Map(
      actors.map((actor) => [actor.id, `${actor.firstName} ${actor.lastName}`]),
    )
    return {
      ...meter,
      statusHistory: meter.statusHistory.map((entry) => ({
        ...entry,
        changedByName: entry.changedBy ? (actorNames.get(entry.changedBy) ?? null) : null,
      })),
      assignmentHistory: meter.assignmentHistory.map((entry) => ({
        ...entry,
        changedByName: entry.changedBy ? (actorNames.get(entry.changedBy) ?? null) : null,
      })),
      totals: {
        readingCount: readings._count._all,
        readingQuantityM3: Number(readings._sum.quantity ?? 0),
        invoiceCount: invoices._count._all,
        billedQuantityM3: Number(invoices._sum.quantityM3 ?? 0),
        billedAmount: Number(invoices._sum.totalAmount ?? 0),
        paidAmount: Number(invoices._sum.paidAmount ?? 0),
      },
    }
  }

  async createMeter(input: MeterData, actorId: string) {
    await this.getPlace(input.placeId)
    try {
      const meter = await this.prisma.$transaction(async (tx) => {
        const created = await tx.meter.create({
          data: { ...input, latitude: input.latitude ?? null, longitude: input.longitude ?? null },
          include: meterInclude,
        })
        await tx.meterStatusHistory.create({
          data: {
            meterId: created.id,
            oldStatus: null,
            newStatus: created.status,
            reason: 'Création du compteur',
            changedBy: actorId,
          },
        })
        await tx.meterAssignmentHistory.create({
          data: {
            meterId: created.id,
            fromPlaceId: null,
            toPlaceId: created.placeId,
            reason: 'Création du compteur',
            changedBy: actorId,
          },
        })
        return created
      })
      await this.audit.log({
        actorId,
        action: 'meter.created',
        entityType: 'meter',
        entityId: meter.id,
        after: input,
      })
      return meter
    } catch (error) {
      this.rethrowUnique(error, 'Le code ou le numéro SONEDE est déjà utilisé.')
    }
  }

  async updateMeter(
    id: string,
    input: Partial<MeterData> & { version: number; assignmentReason?: string },
    actorId: string,
  ) {
    const before = await this.getMeter(id)
    if (before.version !== input.version) throw this.versionConflict()
    if (input.placeId) await this.getPlace(input.placeId)
    const { version, assignmentReason, ...data } = input
    const reassigned = Boolean(data.placeId && data.placeId !== before.placeId)
    if (reassigned && !assignmentReason?.trim()) {
      throw new BadRequestException({
        code: 'ASSIGNMENT_REASON_REQUIRED',
        message: "Un motif est obligatoire lors d'un changement d'affectation.",
      })
    }
    try {
      const updated = await this.prisma.$transaction(async (tx) => {
        const result = await tx.meter.updateMany({
          where: { id, version, deletedAt: null },
          data: { ...data, version: { increment: 1 } },
        })
        if (!result.count) return false
        if (reassigned && data.placeId) {
          await tx.meterAssignmentHistory.create({
            data: {
              meterId: id,
              fromPlaceId: before.placeId,
              toPlaceId: data.placeId,
              reason: assignmentReason!.trim(),
              changedBy: actorId,
            },
          })
        }
        return true
      })
      if (!updated) throw this.versionConflict()
      const meter = await this.getMeter(id)
      await this.audit.log({
        actorId,
        action: 'meter.updated',
        entityType: 'meter',
        entityId: id,
        before: this.meterSnapshot(before),
        after: { ...data, ...(reassigned ? { assignmentReason } : {}) },
      })
      return meter
    } catch (error) {
      this.rethrowUnique(error, 'Le code ou le numéro SONEDE est déjà utilisé.')
    }
  }

  async changeMeterStatus(
    id: string,
    input: { status: 'active' | 'stopped' | 'cancelled'; reason: string; version: number },
    actorId: string,
  ) {
    const before = await this.getMeter(id)
    if (before.version !== input.version) throw this.versionConflict()
    if (before.status === input.status) return before
    await this.prisma.$transaction(async (tx) => {
      const result = await tx.meter.updateMany({
        where: { id, version: input.version, deletedAt: null },
        data: {
          status: input.status,
          cancelledAt: input.status === 'cancelled' ? new Date() : null,
          version: { increment: 1 },
        },
      })
      if (!result.count) throw this.versionConflict()
      await tx.meterStatusHistory.create({
        data: {
          meterId: id,
          oldStatus: before.status,
          newStatus: input.status,
          reason: input.reason,
          changedBy: actorId,
        },
      })
    })
    const meter = await this.getMeter(id)
    await this.audit.log({
      actorId,
      action: 'meter.status_changed',
      entityType: 'meter',
      entityId: id,
      before: { status: before.status },
      after: { status: input.status, reason: input.reason },
    })
    return meter
  }

  async meterHistory(id: string) {
    await this.getMeter(id)
    return this.prisma.meterStatusHistory.findMany({
      where: { meterId: id },
      orderBy: { changedAt: 'desc' },
    })
  }

  async meterAssignmentHistory(id: string) {
    await this.getMeter(id)
    return this.prisma.meterAssignmentHistory.findMany({
      where: { meterId: id },
      include: {
        fromPlace: { select: { id: true, code: true, nameFr: true, nameAr: true } },
        toPlace: { select: { id: true, code: true, nameFr: true, nameAr: true } },
      },
      orderBy: { changedAt: 'desc' },
    })
  }

  async updateMeterLocation(
    id: string,
    input: {
      latitude?: number | null
      longitude?: number | null
      locationVerified?: boolean
      version: number
    },
    actorId: string,
  ) {
    const before = await this.getMeter(id)
    if (before.version !== input.version) throw this.versionConflict()
    const result = await this.prisma.meter.updateMany({
      where: { id, version: input.version, deletedAt: null },
      data: {
        latitude: input.latitude,
        longitude: input.longitude,
        locationVerified: input.locationVerified ?? before.locationVerified,
        version: { increment: 1 },
      },
    })
    if (!result.count) throw this.versionConflict()
    const meter = await this.getMeter(id)
    await this.audit.log({
      actorId,
      action: 'meter.location_updated',
      entityType: 'meter',
      entityId: id,
      before: {
        latitude: before.latitude,
        longitude: before.longitude,
        locationVerified: before.locationVerified,
      },
      after: input,
    })
    return meter
  }

  async removeMeter(id: string, actorId: string) {
    const meter = await this.getMeter(id)
    await this.prisma.meter.update({
      where: { id },
      data: { deletedAt: new Date(), version: { increment: 1 } },
    })
    await this.audit.log({
      actorId,
      action: 'meter.deleted',
      entityType: 'meter',
      entityId: id,
      before: this.meterSnapshot(meter),
    })
  }

  private async ensureCategory(id: string) {
    const category = await this.prisma.meterCategory.findFirst({ where: { id, isActive: true } })
    if (!category)
      throw new NotFoundException({
        code: 'CATEGORY_NOT_FOUND',
        message: 'Catégorie introuvable ou inactive.',
      })
  }
  private notFound(message: string) {
    return new NotFoundException({ code: 'NOT_FOUND', message })
  }
  private versionConflict() {
    return new ConflictException({
      code: 'VERSION_CONFLICT',
      message: 'Cet enregistrement a été modifié. Rechargez la page avant de réessayer.',
    })
  }
  private rethrowUnique(error: unknown, message: string): never {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002')
      throw new ConflictException({ code: 'DUPLICATE', message })
    throw error
  }
  private paginated<T>(data: T[], total: number, page: number, pageSize: number) {
    return {
      data,
      meta: { page, pageSize, total, totalPages: Math.max(1, Math.ceil(total / pageSize)) },
    }
  }
  private placeSnapshot(place: {
    code: string
    nameFr: string
    nameAr: string | null
    categoryId: string
    addressFr: string | null
    addressAr: string | null
    district: string | null
  }) {
    return {
      code: place.code,
      nameFr: place.nameFr,
      nameAr: place.nameAr,
      categoryId: place.categoryId,
      addressFr: place.addressFr,
      addressAr: place.addressAr,
      district: place.district,
    }
  }
  private meterSnapshot(meter: {
    code: string
    sonedeNumber: string | null
    placeId: string
    status: string
    latitude: Prisma.Decimal | null
    longitude: Prisma.Decimal | null
    version: number
  }) {
    return {
      code: meter.code,
      sonedeNumber: meter.sonedeNumber,
      placeId: meter.placeId,
      status: meter.status,
      latitude: meter.latitude?.toString() ?? null,
      longitude: meter.longitude?.toString() ?? null,
      version: meter.version,
    }
  }
}
