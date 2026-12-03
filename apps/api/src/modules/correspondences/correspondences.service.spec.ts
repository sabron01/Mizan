import { Injectable, NotFoundException } from '@nestjs/common'
import { z } from 'zod'
import { PrismaService } from '../../prisma/prisma.service'
import { AuditService } from '../audit/audit.service'
import { CorrespondencesService } from './correspondences.service'
import {
  correspondenceTemplateSchema,
  correspondenceSchema,
} from './correspondences.schemas'

type CorrespondenceTemplateInput = z.infer<typeof correspondenceTemplateSchema>
type CorrespondenceInput = z.infer<typeof correspondenceSchema>

const makePrisma = () => ({
  correspondenceTemplate: { findMany: jest.fn(), count: jest.fn(), findUnique: jest.fn(), create: jest.fn(), update: jest.fn(), delete: jest.fn() },
  correspondence: { findMany: jest.fn(), count: jest.fn(), findUnique: jest.fn(), create: jest.fn(), update: jest.fn(), delete: jest.fn() },
  correspondenceEvent: { create: jest.fn() },
  auditLog: { create: jest.fn() },
  $transaction: jest.fn(),
})

describe('CorrespondencesService', () => {
  let service: any
  let prisma: ReturnType<typeof makePrisma>
  let audit: AuditService

  beforeEach(() => {
    jest.clearAllMocks()
    prisma = makePrisma() as any
    jest.mocked(prisma.$transaction).mockResolvedValue([[], 0])
    audit = new AuditService(prisma as unknown as PrismaService)
    service = new CorrespondencesService(prisma as unknown as PrismaService, audit)
  })

  describe('createTemplate', () => {
    it('crée un modèle de correspondance', async () => {
      jest.mocked(prisma.correspondenceTemplate.create).mockResolvedValue({ id: 'tpl-1', code: 'claim' } as any)
      jest.mocked(prisma.auditLog.create).mockResolvedValue({})

      const result = await service.createTemplate(
        { code: 'claim', labelFr: 'Réclamation', labelAr: '????', subjectFr: 'S', subjectAr: 'S', bodyFr: 'B', bodyAr: 'B', attachmentType: null, isActive: true } as CorrespondenceTemplateInput,
        'user-1',
      )
      expect(result.id).toBe('tpl-1')
      expect(prisma.auditLog.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ action: 'correspondence_template.created', entityId: 'tpl-1' }),
        }),
      )
    })
  })

  describe('create', () => {
    it('génère une correspondance depuis un modèle', async () => {
      jest.mocked(prisma.correspondenceTemplate.findUnique).mockResolvedValue({
        id: 'tpl-1',
        code: 'claim',
        subjectFr: 'Objet du modèle',
        subjectAr: '???????',
        bodyFr: 'Corps du modèle',
        bodyAr: '??????',
        labelFr: 'Réclamation',
        labelAr: '???????',
        attachmentType: null,
        isActive: true,
      } as any)
      jest.mocked(prisma.correspondence.create).mockResolvedValue({ id: 'corr-1', status: 'draft' } as any)
      jest.mocked(prisma.correspondence.findUnique).mockResolvedValue({ id: 'corr-1', status: 'draft' } as any)
      jest.mocked(prisma.auditLog.create).mockResolvedValue({})

      const result = await service.create(
        {
          templateId: 'tpl-1',
          recipientOrg: 'Office de l’eau',
          meterId: 'meter-1',
          subjectFr: '',
          subjectAr: '',
          bodyFr: '',
          bodyAr: '',
          date: new Date('2026-12-01'),
          responseDueDate: null,
        } as CorrespondenceInput,
        'user-1',
      )
      expect(result.id).toBe('corr-1')
      expect(prisma.correspondence.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ subjectFr: 'Objet du modèle', status: 'draft' }),
        }),
      )
    })  })

  describe('send', () => {
    it('marque la correspondance comme envoyée et journalise l’événement', async () => {
      jest.mocked(prisma.correspondence.findUnique).mockResolvedValue({ id: 'corr-1', status: 'draft' } as any)
      jest.mocked(prisma.correspondence.update).mockResolvedValue({ id: 'corr-1', status: 'sent', sentAt: new Date() } as any)
      jest.mocked(prisma.correspondenceEvent.create).mockResolvedValue({} as any)
      jest.mocked(prisma.auditLog.create).mockResolvedValue({})

      const result = await service.send('corr-1', 'user-1')
      expect(result.status).toBe('sent')
      expect(prisma.correspondenceEvent.create).toHaveBeenCalledWith(
        expect.objectContaining({ data: expect.objectContaining({ correspondenceId: 'corr-1', type: 'sent' }) }),
      )
      expect(prisma.auditLog.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ action: 'correspondence.sent', entityId: 'corr-1' }),
        }),
      )
    })
  })

  describe('get', () => {
    it('lève 404 si la correspondance est introuvable', async () => {
      jest.mocked(prisma.correspondence.findUnique).mockResolvedValue(null)
      await expect(service.get('corr-404')).rejects.toThrow(NotFoundException)
    })
  })
})
