import { ServiceUnavailableException } from '@nestjs/common'
import { PrismaService } from '../../prisma/prisma.service'
import { HealthController } from './health.controller'

const makePrisma = () => ({ $queryRaw: jest.fn() })

describe('HealthController', () => {
  let controller: HealthController
  let prisma: ReturnType<typeof makePrisma>

  beforeEach(() => {
    prisma = makePrisma()
    controller = new HealthController(prisma as unknown as PrismaService)
  })

  it('expose un état vivant sans dépendance', () => {
    const result = controller.live()
    expect(result.status).toBe('ok')
    expect(result.service).toBe('mizan-api')
  })

  it('signale la base disponible quand la requête passe', async () => {
    prisma.$queryRaw.mockResolvedValue([{ '?column?': 1 }])
    const result = await controller.ready()
    expect(result).toMatchObject({ status: 'ok', database: 'up' })
  })

  it('renvoie 503 quand la base est indisponible', async () => {
    prisma.$queryRaw.mockRejectedValue(new Error('connection refused'))
    await expect(controller.ready()).rejects.toThrow(ServiceUnavailableException)
  })
})
