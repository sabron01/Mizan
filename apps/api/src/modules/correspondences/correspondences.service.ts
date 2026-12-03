import { Injectable, NotFoundException } from '@nestjs/common'
import { z } from 'zod'
import { Prisma } from '@prisma/client'
import { PrismaService } from '../../prisma/prisma.service'
import { AuditService } from '../audit/audit.service'
import {
  correspondenceTemplateSchema,
  updateCorrespondenceTemplateSchema,
  listCorrespondenceTemplatesSchema,
  correspondenceSchema,
  updateCorrespondenceSchema,
  listCorrespondenceSchema,
} from './correspondences.schemas'

type CorrespondenceTemplateInput = z.infer<typeof correspondenceTemplateSchema>
type CorrespondenceTemplateUpdate = z.infer<typeof updateCorrespondenceTemplateSchema>
type CorrespondenceInput = z.infer<typeof correspondenceSchema>
type CorrespondenceUpdate = z.infer<typeof updateCorrespondenceSchema>
type ListCorrespondenceParams = z.infer<typeof listCorrespondenceSchema>

@Injectable()
export class CorrespondencesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  // ---------- Templates (E11.1) ----------

  async listTemplates(params: { isActive?: boolean; q?: string; page?: number; pageSize?: number }) {
    const where: Prisma.CorrespondenceTemplateWhereInput = {
      ...(params.isActive !== undefined ? { isActive: params.isActive } : {}),
      ...(params.q
        ? {
            OR: [
              { code: { contains: params.q, mode: 'insensitive' } },
              { labelFr: { contains: params.q, mode: 'insensitive' } },
              { labelAr: { contains: params.q, mode: 'insensitive' } },
            ],
          }
        : {}),
    }
    const page = params.page ?? 1
    const pageSize = params.pageSize ?? 20
    const [data, total] = await this.prisma.$transaction([
      this.prisma.correspondenceTemplate.findMany({
        where,
        orderBy: { code: 'asc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.correspondenceTemplate.count({ where }),
    ])
    return { data, total }
  }

  async getTemplate(id: string) {
    const template = await this.prisma.correspondenceTemplate.findUnique({ where: { id } })
    if (!template) throw new NotFoundException({ code: 'NOT_FOUND', message: 'Modèle introuvable.' })
    return template
  }

  async createTemplate(input: CorrespondenceTemplateInput, actorId: string) {
    const template = await this.prisma.correspondenceTemplate.create({ data: input })
    await this.audit.log({
      actorId,
      action: 'correspondence_template.created',
      entityType: 'correspondence_template',
      entityId: template.id,
      after: input,
    })
    return template
  }

  async updateTemplate(id: string, input: CorrespondenceTemplateUpdate, actorId: string) {
    const before = await this.getTemplate(id)
    const template = await this.prisma.correspondenceTemplate.update({ where: { id }, data: input })
    await this.audit.log({
      actorId,
      action: 'correspondence_template.updated',
      entityType: 'correspondence_template',
      entityId: id,
      before: this.templateSnapshot(before),
      after: input,
    })
    return template
  }

  async deleteTemplate(id: string, actorId: string) {
    const template = await this.getTemplate(id)
    await this.prisma.correspondenceTemplate.delete({ where: { id } })
    await this.audit.log({
      actorId,
      action: 'correspondence_template.deleted',
      entityType: 'correspondence_template',
      entityId: id,
      before: this.templateSnapshot(template),
    })
  }

  // ---------- Correspondence letters (E11.2, E11.3) ----------

  async list(params: ListCorrespondenceParams) {
    const where: Prisma.CorrespondenceWhereInput = {
      ...(params.status ? { status: params.status } : {}),
      ...(params.meterId ? { meterId: params.meterId } : {}),
      ...(params.invoiceId ? { invoiceId: params.invoiceId } : {}),
      ...(params.sanitationAlertId ? { sanitationAlertId: params.sanitationAlertId } : {}),
      ...(params.reconciliationFindingId ? { reconciliationFindingId: params.reconciliationFindingId } : {}),
      ...(params.from || params.to
        ? {
            date: {
              ...(params.from ? { gte: new Date(params.from) } : {}),
              ...(params.to ? { lte: new Date(params.to) } : {}),
            },
          }
        : {}),
    }
    const page = params.page ?? 1
    const pageSize = params.pageSize ?? 20
    const [data, total] = await this.prisma.$transaction([
      this.prisma.correspondence.findMany({
        where,
        include: { template: { select: { id: true, code: true } } },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.correspondence.count({ where }),
    ])
    return { data, total }
  }

  async get(id: string) {
    const correspondence = await this.prisma.correspondence.findUnique({
      where: { id },
      include: { template: { select: { id: true, code: true } } },
    })
    if (!correspondence) throw new NotFoundException({ code: 'NOT_FOUND', message: 'Correspondance introuvable.' })
    return correspondence
  }

  async create(input: CorrespondenceInput, actorId: string) {
    const template = input.templateId
      ? await this.prisma.correspondenceTemplate.findUnique({ where: { id: input.templateId } })
      : null

    const subjectFr = input.subjectFr?.trim() || template?.subjectFr || ''
    const subjectAr = input.subjectAr?.trim() || template?.subjectAr || null
    const bodyFr = input.bodyFr?.trim() || template?.bodyFr || ''
    const bodyAr = input.bodyAr?.trim() || template?.bodyAr || null

    const correspondence = await this.prisma.correspondence.create({
      data: {
        templateId: input.templateId ?? null,
        recipientOrg: input.recipientOrg,
        recipientName: input.recipientName ?? null,
        meterId: input.meterId ?? null,
        invoiceId: input.invoiceId ?? null,
        sanitationAlertId: input.sanitationAlertId ?? null,
        reconciliationFindingId: input.reconciliationFindingId ?? null,
        subjectFr,
        subjectAr,
        bodyFr,
        bodyAr,
        date: input.date,
        responseDueDate: input.responseDueDate ?? null,
        status: 'draft',
        createdById: actorId,
        reference: `MIZ-COR-${Date.now()}-${Math.floor(Math.random() * 1e6).toString(36)}`,
      },
    })
    await this.audit.log({
      actorId,
      action: 'correspondence.created',
      entityType: 'correspondence',
      entityId: correspondence.id,
      after: input,
    })
    return this.getRaw(correspondence.id)
  }

  async update(id: string, input: CorrespondenceUpdate, actorId: string) {
    const before = await this.get(id)
    const correspondence = await this.prisma.correspondence.update({
      where: { id },
      data: {
        ...(input.subjectFr !== undefined ? { subjectFr: input.subjectFr } : {}),
        ...(input.subjectAr !== undefined ? { subjectAr: input.subjectAr } : {}),
        ...(input.bodyFr !== undefined ? { bodyFr: input.bodyFr } : {}),
        ...(input.bodyAr !== undefined ? { bodyAr: input.bodyAr } : {}),
        ...(input.recipientOrg !== undefined ? { recipientOrg: input.recipientOrg } : {}),
        ...(input.recipientName !== undefined ? { recipientName: input.recipientName } : {}),
        ...(input.responseDueDate !== undefined ? { responseDueDate: input.responseDueDate } : {}),
        ...(input.status !== undefined ? { status: input.status } : {}),
      },
    })
    await this.audit.log({
      actorId,
      action: 'correspondence.updated',
      entityType: 'correspondence',
      entityId: id,
      before: { status: before.status },
      after: input,
    })
    return correspondence
  }

  async send(id: string, actorId: string) {
    const before = await this.get(id)
    const correspondence = await this.prisma.correspondence.update({
      where: { id },
      data: { status: 'sent', sentAt: new Date() },
    })
    await this.prisma.correspondenceEvent.create({
      data: {
        correspondenceId: id,
        type: 'sent',
        eventDate: new Date(),
        actorId: actorId,
        notes: 'Lettre envoyée',
      },
    })
    await this.audit.log({
      actorId,
      action: 'correspondence.sent',
      entityType: 'correspondence',
      entityId: id,
      before: { status: before.status },
      after: { status: 'sent', sentAt: correspondence.sentAt },
    })
    return correspondence
  }

  async delete(id: string, actorId: string) {
    const correspondence = await this.get(id)
    await this.prisma.correspondence.delete({ where: { id } })
    await this.audit.log({
      actorId,
      action: 'correspondence.deleted',
      entityType: 'correspondence',
      entityId: id,
      before: correspondence,
    })
  }

  // ---------- Helpers ----------

  private async getRaw(id: string) {
    const correspondence = await this.prisma.correspondence.findUnique({
      where: { id },
      include: { template: { select: { id: true, code: true } } },
    })
    if (!correspondence) throw new NotFoundException({ code: 'NOT_FOUND', message: 'Correspondance introuvable.' })
    return correspondence
  }

  private templateSnapshot(template: {
    code: string
    labelFr: string
    labelAr: string | null
    subjectFr: string
    subjectAr: string | null
    bodyFr: string
    bodyAr: string | null
    attachmentType: string | null
    isActive: boolean
  }) {
    return {
      code: template.code,
      labelFr: template.labelFr,
      labelAr: template.labelAr,
      subjectFr: template.subjectFr,
      subjectAr: template.subjectAr,
      bodyFr: template.bodyFr,
      bodyAr: template.bodyAr,
      attachmentType: template.attachmentType,
      isActive: template.isActive,
    }
  }
}
