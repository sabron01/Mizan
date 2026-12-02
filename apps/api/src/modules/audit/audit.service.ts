import { Injectable, Logger } from '@nestjs/common'
import { Prisma } from '@prisma/client'
import { PrismaService } from '../../prisma/prisma.service'
import { currentRequestContext } from '../../common/request-context'

export interface AuditInput {
  actorId?: string | null
  action: string
  entityType: string
  entityId?: string | null
  before?: unknown
  after?: unknown
  ip?: string | null
  userAgent?: string | null
  requestId?: string | null
}

@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name)

  constructor(private readonly prisma: PrismaService) {}

  /** Journalise une action sensible. Ne fait jamais échouer l'opération métier. */
  async log(input: AuditInput): Promise<void> {
    try {
      const context = currentRequestContext()
      await this.prisma.auditLog.create({
        data: {
          actorId: input.actorId ?? null,
          action: input.action,
          entityType: input.entityType,
          entityId: input.entityId ?? null,
          before: (input.before ?? undefined) as Prisma.InputJsonValue | undefined,
          after: (input.after ?? undefined) as Prisma.InputJsonValue | undefined,
          ip: input.ip ?? context?.ip ?? null,
          userAgent: input.userAgent ?? context?.userAgent ?? null,
          requestId: input.requestId ?? context?.requestId ?? null,
        },
      })
    } catch (error) {
      this.logger.error(`Échec de journalisation: ${(error as Error).message}`)
    }
  }

  async list(params: {
    page: number
    pageSize: number
    action?: string
    entityType?: string
    entityId?: string
    actorId?: string
    q?: string
    from?: string
    to?: string
  }) {
    const where: Prisma.AuditLogWhereInput = {
      ...(params.action ? { action: params.action } : {}),
      ...(params.entityType ? { entityType: params.entityType } : {}),
      ...(params.entityId ? { entityId: params.entityId } : {}),
      ...(params.actorId ? { actorId: params.actorId } : {}),
      ...(params.q
        ? {
            OR: [
              { action: { contains: params.q, mode: 'insensitive' } },
              { entityId: { contains: params.q, mode: 'insensitive' } },
              { actor: { email: { contains: params.q, mode: 'insensitive' } } },
              { actor: { firstName: { contains: params.q, mode: 'insensitive' } } },
              { actor: { lastName: { contains: params.q, mode: 'insensitive' } } },
            ],
          }
        : {}),
      ...(params.from || params.to
        ? {
            createdAt: {
              ...(params.from ? { gte: new Date(params.from) } : {}),
              ...(params.to ? { lte: new Date(params.to) } : {}),
            },
          }
        : {}),
    }

    const [data, total] = await this.prisma.$transaction([
      this.prisma.auditLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (params.page - 1) * params.pageSize,
        take: params.pageSize,
        include: { actor: { select: { id: true, firstName: true, lastName: true, email: true } } },
      }),
      this.prisma.auditLog.count({ where }),
    ])

    return {
      data,
      meta: {
        page: params.page,
        pageSize: params.pageSize,
        total,
        totalPages: Math.max(1, Math.ceil(total / params.pageSize)),
      },
    }
  }
}
