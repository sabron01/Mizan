import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common'
import { Prisma, AnomalyStatus } from '@prisma/client'
import type { RequestUser } from '../../common/request-user'
import { assertNotSelfValidation } from '../../common/separation-of-duties'
import { PrismaService } from '../../prisma/prisma.service'
import { AuditService } from '../audit/audit.service'
import type { z } from 'zod'
import { createAnomalySchema, listAnomaliesSchema, transitionAnomalySchema } from './anomalies.schemas'

type CreateInput = z.infer<typeof createAnomalySchema>
type ListInput = z.infer<typeof listAnomaliesSchema>
type TransitionInput = z.infer<typeof transitionAnomalySchema>

const anomalyInclude = {
  meter: { select: { id: true, code: true, sonedeNumber: true } },
  invoice: { select: { id: true, invoiceNumber: true, periodStart: true, periodEnd: true } },
  assignedTo: { select: { id: true, firstName: true, lastName: true, email: true } },
  createdBy: { select: { id: true, firstName: true, lastName: true, email: true } },
  events: {
    orderBy: { createdAt: 'asc' as const },
    include: { actor: { select: { id: true, firstName: true, lastName: true } } },
  },
} satisfies Prisma.AnomalyInclude

@Injectable()
export class AnomaliesService {
  constructor(private readonly prisma: PrismaService, private readonly audit: AuditService) {}

  async list(params: ListInput) {
    const where: Prisma.AnomalyWhereInput = {
      ...(params.status ? { status: params.status } : {}),
      ...(params.meterId ? { meterId: params.meterId } : {}),
      ...(params.assignedToId ? { assignedToId: params.assignedToId } : {}),
      ...(params.q ? {
        OR: [
          { type: { contains: params.q, mode: 'insensitive' } },
          { description: { contains: params.q, mode: 'insensitive' } },
          { meter: { code: { contains: params.q, mode: 'insensitive' } } },
        ],
      } : {}),
    }
    const [data, total] = await this.prisma.$transaction([
      this.prisma.anomaly.findMany({
        where, include: anomalyInclude, orderBy: { updatedAt: 'desc' },
        skip: (params.page - 1) * params.pageSize, take: params.pageSize,
      }),
      this.prisma.anomaly.count({ where }),
    ])
    return { data, meta: { page: params.page, pageSize: params.pageSize, total, totalPages: Math.max(1, Math.ceil(total / params.pageSize)) } }
  }

  async get(id: string) {
    const anomaly = await this.prisma.anomaly.findUnique({ where: { id }, include: anomalyInclude })
    if (!anomaly) throw new NotFoundException({ code: 'ANOMALY_NOT_FOUND', message: 'Anomalie introuvable.' })
    return anomaly
  }

  async create(input: CreateInput, actorId: string) {
    const meter = await this.prisma.meter.findUnique({ where: { id: input.meterId }, select: { id: true } })
    if (!meter) throw new NotFoundException({ code: 'METER_NOT_FOUND', message: 'Compteur introuvable.' })
    if (input.invoiceId) {
      const invoice = await this.prisma.invoice.findUnique({ where: { id: input.invoiceId }, select: { id: true, meterId: true } })
      if (!invoice || invoice.meterId !== input.meterId) throw new BadRequestException({ code: 'INVOICE_METER_MISMATCH', message: 'La facture ne correspond pas au compteur.' })
    }
    if (input.reconciliationRunId) {
      const run = await this.prisma.reconciliationRun.findUnique({ where: { id: input.reconciliationRunId }, select: { id: true, meterId: true } })
      if (!run || run.meterId !== input.meterId) throw new BadRequestException({ code: 'RUN_METER_MISMATCH', message: 'Le rapprochement ne correspond pas au compteur.' })
    }
    const anomaly = await this.prisma.$transaction(async (tx) => {
      const created = await tx.anomaly.create({
        data: {
          meterId: input.meterId, invoiceId: input.invoiceId ?? null,
          reconciliationRunId: input.reconciliationRunId ?? null,
          type: input.type, description: input.description, createdById: actorId,
          events: { create: { eventType: 'created', newStatus: AnomalyStatus.new, comment: input.description, actorId } },
        },
        include: anomalyInclude,
      })
      return created
    })
    await this.audit.log({ actorId, action: 'anomaly.created', entityType: 'anomaly', entityId: anomaly.id, after: input })
    return anomaly
  }

  async transition(id: string, input: TransitionInput, actor: RequestUser) {
    const before = await this.get(id)
    const from = before.status
    const to = input.status
    const manager = actor.permissions.has('anomalies.validate')
    const agent = actor.permissions.has('anomalies.update')
    if (!agent && !manager) throw new ForbiddenException()
    const allowedAgent = (from === AnomalyStatus.new && to === AnomalyStatus.in_progress)
      || (from === AnomalyStatus.in_progress && to === AnomalyStatus.pending_validation)
      || (from === AnomalyStatus.rejected && to === AnomalyStatus.in_progress)
    const allowedManager = from === AnomalyStatus.pending_validation
      && (to === AnomalyStatus.closed || to === AnomalyStatus.rejected)
    if (allowedManager && !manager) throw new ForbiddenException({ code: 'ANOMALY_MANAGER_REQUIRED', message: 'Seul un responsable habilité peut valider ou rejeter la clôture.' })
    if (allowedAgent && !agent) throw new ForbiddenException({ code: 'ANOMALY_AGENT_REQUIRED', message: 'Seul un agent de traitement peut faire avancer cette anomalie.' })
    if (!allowedAgent && !allowedManager) throw new ConflictException({ code: 'INVALID_ANOMALY_TRANSITION', message: 'Cette transition de statut n’est pas autorisée.' })
    if (to === AnomalyStatus.closed) assertNotSelfValidation(actor.id, before.createdById)
    if (to === AnomalyStatus.rejected && input.comment.trim().length < 3) {
      throw new BadRequestException({ code: 'REJECTION_COMMENT_REQUIRED', message: 'Un motif de rejet détaillé est obligatoire.' })
    }
    const updated = await this.prisma.$transaction(async (tx) => {
      await tx.anomaly.update({
        where: { id },
        data: { status: to, ...(to === AnomalyStatus.closed ? { closedAt: new Date() } : to === AnomalyStatus.rejected ? { closedAt: null } : {}) },
      })
      await tx.anomalyEvent.create({
        data: { anomalyId: id, eventType: to === AnomalyStatus.closed ? 'validated' : to === AnomalyStatus.rejected ? 'rejected' : 'status_changed', oldStatus: from, newStatus: to, comment: input.comment, actorId: actor.id },
      })
      return tx.anomaly.findUniqueOrThrow({ where: { id }, include: anomalyInclude })
    })
    await this.audit.log({ actorId: actor.id, action: 'anomaly.status_changed', entityType: 'anomaly', entityId: id, before: { status: from }, after: { status: to, comment: input.comment } })
    return updated
  }
}
