import { ConflictException, Injectable, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../../prisma/prisma.service'
import { AuditService } from '../audit/audit.service'
import type { TrashEntity } from './trash.schemas'

const LIMIT = 100

@Injectable()
export class TrashService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async list() {
    const [meters, places, readings, invoices] = await Promise.all([
      this.prisma.meter.findMany({
        where: { deletedAt: { not: null } },
        orderBy: { deletedAt: 'desc' },
        take: LIMIT,
        select: {
          id: true,
          code: true,
          sonedeNumber: true,
          status: true,
          deletedAt: true,
          place: { select: { id: true, code: true, nameFr: true, nameAr: true } },
        },
      }),
      this.prisma.place.findMany({
        where: { deletedAt: { not: null } },
        orderBy: { deletedAt: 'desc' },
        take: LIMIT,
        select: { id: true, code: true, nameFr: true, nameAr: true, deletedAt: true },
      }),
      this.prisma.reading.findMany({
        where: { deletedAt: { not: null } },
        orderBy: { deletedAt: 'desc' },
        take: LIMIT,
        select: {
          id: true,
          readingDate: true,
          quantity: true,
          deletedAt: true,
          meter: { select: { id: true, code: true } },
        },
      }),
      this.prisma.invoice.findMany({
        where: { deletedAt: { not: null } },
        orderBy: { deletedAt: 'desc' },
        take: LIMIT,
        select: {
          id: true,
          number: true,
          invoiceDate: true,
          totalAmount: true,
          deletedAt: true,
          meter: { select: { id: true, code: true } },
        },
      }),
    ])

    return {
      meters,
      places,
      readings,
      invoices,
      counts: {
        meters: meters.length,
        places: places.length,
        readings: readings.length,
        invoices: invoices.length,
        total: meters.length + places.length + readings.length + invoices.length,
      },
    }
  }

  async restore(entity: TrashEntity, id: string, actorId: string) {
    const record = await this.findDeleted(entity, id)
    if (!record) {
      throw new NotFoundException({ code: 'NOT_FOUND', message: 'Élément introuvable dans la corbeille.' })
    }

    switch (entity) {
      case 'meters':
        await this.prisma.meter.update({ where: { id }, data: { deletedAt: null } })
        break
      case 'places':
        await this.prisma.place.update({ where: { id }, data: { deletedAt: null } })
        break
      case 'readings':
        await this.prisma.reading.update({ where: { id }, data: { deletedAt: null } })
        break
      case 'invoices':
        await this.prisma.invoice.update({ where: { id }, data: { deletedAt: null } })
        break
    }

    await this.audit.log({
      actorId,
      action: 'trash.restored',
      entityType: entity,
      entityId: id,
      before: { deletedAt: (record as { deletedAt?: Date | null }).deletedAt ?? null },
      after: { deletedAt: null },
    })

    return { ok: true, entity, id }
  }

  async purge(entity: TrashEntity, id: string, actorId: string) {
    const record = await this.findDeleted(entity, id)
    if (!record) {
      throw new NotFoundException({ code: 'NOT_FOUND', message: 'Élément introuvable dans la corbeille.' })
    }

    try {
      switch (entity) {
        case 'meters':
          await this.prisma.meter.delete({ where: { id } })
          break
        case 'places':
          await this.prisma.place.delete({ where: { id } })
          break
        case 'readings':
          await this.prisma.reading.delete({ where: { id } })
          break
        case 'invoices':
          await this.prisma.invoice.delete({ where: { id } })
          break
      }
    } catch {
      throw new ConflictException({
        code: 'PURGE_BLOCKED',
        message: 'Cet élément est référencé par d’autres données et ne peut pas être purgé.',
      })
    }

    await this.audit.log({
      actorId,
      action: 'trash.purged',
      entityType: entity,
      entityId: id,
      before: record,
      after: null,
    })

    return { ok: true, entity, id }
  }

  private async findDeleted(entity: TrashEntity, id: string) {
    switch (entity) {
      case 'meters':
        return this.prisma.meter.findFirst({ where: { id, deletedAt: { not: null } } })
      case 'places':
        return this.prisma.place.findFirst({ where: { id, deletedAt: { not: null } } })
      case 'readings':
        return this.prisma.reading.findFirst({ where: { id, deletedAt: { not: null } } })
      case 'invoices':
        return this.prisma.invoice.findFirst({ where: { id, deletedAt: { not: null } } })
    }
  }
}
