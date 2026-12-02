import { Injectable } from '@nestjs/common'
import { PrismaService } from '../../prisma/prisma.service'

@Injectable()
export class ExercisesService {
  constructor(private readonly prisma: PrismaService) {}

  list() {
    return this.prisma.exercise.findMany({
      orderBy: { year: 'desc' },
      include: { periods: { orderBy: { startDate: 'asc' } } },
    })
  }
}
