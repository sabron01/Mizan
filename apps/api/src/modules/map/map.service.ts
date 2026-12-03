import { Injectable } from '@nestjs/common'
import { z } from 'zod'
import { Prisma } from '@prisma/client'
import { PrismaService } from '../../prisma/prisma.service'
import { listMapMetersSchema, listMapPlacesSchema } from './map.schemas'

type ListMapMetersParams = z.infer<typeof listMapMetersSchema>
type ListMapPlacesParams = z.infer<typeof listMapPlacesSchema>

type MapMeterMarker = {
  id: string
  code: string
  sonedeNumber: string | null
  status: string | null
  latitude: number | null
  longitude: number | null
  locationVerified: boolean
  place: {
    id: string
    code: string
    nameFr: string
    nameAr: string | null
    category: { id: string; code: string; labelFr: string; labelAr: string | null } | null
  } | null
}

@Injectable()
export class MapService {
  constructor(private readonly prisma: PrismaService) {}

  // ---------- E13.1 - Liste des compteurs localises (markers) ----------

  async listMeters(params: ListMapMetersParams) {
    const page = params.page ?? 1
    const pageSize = params.pageSize ?? 200
    const where: Prisma.MeterWhereInput = {
      deletedAt: null,
      ...(params.status ? { status: params.status } : {}),
      ...(params.categoryId ? { place: { categoryId: params.categoryId } } : {}),
      ...(params.q
        ? {
            OR: [
              { code: { contains: params.q, mode: 'insensitive' } },
              { sonedeNumber: { contains: params.q, mode: 'insensitive' } },
              { place: { OR: [{ code: { contains: params.q, mode: 'insensitive' } }, { nameFr: { contains: params.q, mode: 'insensitive' } }, { nameAr: { contains: params.q, mode: 'insensitive' } }] } },
            ],
          }
        : {}),
    }
    const [meters, total] = await this.prisma.$transaction([
      this.prisma.meter.findMany({
        where,
        include: { place: { include: { category: true } } },
        orderBy: { code: 'asc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.meter.count({ where }),
    ])
    const data = meters.map((m) => this.toMarker(m))
    return { data, total }
  }

  async listPlaces(params: ListMapPlacesParams) {
    const page = params.page ?? 1
    const pageSize = params.pageSize ?? 50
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
    const [places, total] = await this.prisma.$transaction([
      this.prisma.place.findMany({
        where,
        include: { category: true, _count: { select: { meters: { where: { deletedAt: null } } } } },
        orderBy: { code: 'asc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.place.count({ where }),
    ])
    return { data: places, total }
  }

  // ---------- Helpers ----------

  private toMarker(meter: {
    id: string
    code: string
    sonedeNumber: string | null
    status: string | null
    latitude: Prisma.Decimal | null
    longitude: Prisma.Decimal | null
    locationVerified: boolean
    place: {
      id: string
      code: string
      nameFr: string
      nameAr: string | null
      category: { id: string; code: string; labelFr: string; labelAr: string | null } | null
    } | null
  }): MapMeterMarker {
    return {
      id: meter.id,
      code: meter.code,
      sonedeNumber: meter.sonedeNumber,
      status: meter.status,
      latitude: meter.latitude ? meter.latitude.toNumber() : null,
      longitude: meter.longitude ? meter.longitude.toNumber() : null,
      locationVerified: meter.locationVerified,
      place: meter.place
        ? {
            id: meter.place.id,
            code: meter.place.code,
            nameFr: meter.place.nameFr,
            nameAr: meter.place.nameAr,
            category: meter.place.category
              ? {
                  id: meter.place.category.id,
                  code: meter.place.category.code,
                  labelFr: meter.place.category.labelFr,
                  labelAr: meter.place.category.labelAr,
                }
              : null,
          }
        : null,
    }
  }
}
