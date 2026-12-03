import { Injectable, NotFoundException } from '@nestjs/common'
import { z } from 'zod'
import { PrismaService } from '../../prisma/prisma.service'
import { MapService } from './map.service'
import { listMapMetersSchema, listMapPlacesSchema } from './map.schemas'

type ListMapMetersParams = z.infer<typeof listMapMetersSchema>
type ListMapPlacesParams = z.infer<typeof listMapPlacesSchema>

const makePrisma = () => ({
  meter: { findMany: jest.fn(), count: jest.fn() },
  place: { findMany: jest.fn(), count: jest.fn() },
  auditLog: { create: jest.fn() },
  $transaction: jest.fn(),
})

describe('MapService', () => {
  let service: any
  let prisma: ReturnType<typeof makePrisma>

  beforeEach(() => {
    jest.clearAllMocks()
    prisma = makePrisma() as any
    service = new MapService(prisma as unknown as PrismaService)
  })

  describe('listMeters', () => {
    it('retourne les compteurs positionsnes pour la carte', async () => {
      jest.mocked(prisma.$transaction).mockResolvedValue([
        [
          {
            id: 'meter-1',
            code: 'CTR-001',
            sonedeNumber: 'SND-001',
            status: 'active',
            latitude: { toNumber: () => 33.86 } as any,
            longitude: { toNumber: () => 10.78 } as any,
            locationVerified: true,
            place: {
              id: 'place-1',
              code: 'TATA-OUINE',
              nameFr: 'Tataouine Nord',
              nameAr: '????',
              category: { id: 'cat-1', code: 'domestic', labelFr: 'Domestique', labelAr: '????' },
            },
          },
        ],
        1,
      ])
      jest.mocked(prisma.meter.count).mockResolvedValue(1)

      const result = await service.listMeters({ page: 1, pageSize: 200 } as ListMapMetersParams)
      expect(result.total).toBe(1)
      expect(result.data[0].code).toBe('CTR-001')
      expect(result.data[0].latitude).toBe(33.86)
      expect(result.data[0].longitude).toBe(10.78)
      expect(result.data[0].status).toBe('active')
      expect(result.data[0].place.category.code).toBe('domestic')
    })
  })

  describe('listPlaces', () => {
    it('retourne les lieux avec leurs categories', async () => {
      jest.mocked(prisma.$transaction).mockResolvedValue([
        [
          {
            id: 'place-1',
            code: 'TATA-OUINE',
            nameFr: 'Tataouine Nord',
            nameAr: '????',
            category: { id: 'cat-1', code: 'domestic', labelFr: 'Domestique', labelAr: '????' },
            _count: { meters: { where: { deletedAt: null } } },
          },
        ],
        1,
      ])
      jest.mocked(prisma.place.count).mockResolvedValue(1)

      const result = await service.listPlaces({ page: 1, pageSize: 50 } as ListMapPlacesParams)
      expect(result.total).toBe(1)
      expect(result.data[0].code).toBe('TATA-OUINE')
    })
  })
})
