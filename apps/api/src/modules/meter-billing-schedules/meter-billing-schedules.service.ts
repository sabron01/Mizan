import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common'
import { PrismaService } from '../../prisma/prisma.service'
import { AuditService } from '../audit/audit.service'
import { BillingCycleService } from './billing-cycle.service'
import type { z } from 'zod'
import { createScheduleSchema, previewScheduleSchema } from './meter-billing-schedules.schemas'

type CreateScheduleInput = z.infer<typeof createScheduleSchema>
type PreviewInput = z.infer<typeof previewScheduleSchema>

const day = (date: Date) => new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()))

@Injectable()
export class MeterBillingSchedulesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly cycles: BillingCycleService,
  ) {}

  async list(meterId: string) {
    const meter = await this.prisma.meter.findFirst({
      where: { id: meterId, deletedAt: null },
      select: { id: true, code: true, sonedeNumber: true },
    })
    if (!meter) throw new NotFoundException({ code: 'METER_NOT_FOUND', message: 'Compteur introuvable.' })
    const data = await this.prisma.meterBillingSchedule.findMany({
      where: { meterId },
      orderBy: { effectiveFrom: 'desc' },
      include: { createdBy: { select: { id: true, firstName: true, lastName: true } } },
    })
    return { meter, data }
  }

  async current(meterId: string, at = new Date()) {
    const schedule = await this.prisma.meterBillingSchedule.findFirst({
      where: { meterId, effectiveFrom: { lte: day(at) }, OR: [{ effectiveTo: null }, { effectiveTo: { gt: day(at) } }] },
      orderBy: { effectiveFrom: 'desc' },
    })
    return schedule
  }

  preview(input: PreviewInput) {
    const from = input.from ?? new Date()
    return this.cycles.generate({
      startMonth: input.startMonth,
      cycleMonths: input.cycleMonths,
      from,
      count: input.count,
    }).map((cycle) => ({
      start: cycle.start.toISOString().slice(0, 10),
      endExclusive: cycle.endExclusive.toISOString().slice(0, 10),
      displayedEnd: this.cycles.addDays(cycle.endExclusive, -1).toISOString().slice(0, 10),
    }))
  }

  async create(meterId: string, input: CreateScheduleInput, actorId: string) {
    const meter = await this.prisma.meter.findFirst({
      where: { id: meterId, deletedAt: null },
      select: { id: true, status: true },
    })
    if (!meter) throw new NotFoundException({ code: 'METER_NOT_FOUND', message: 'Compteur introuvable.' })
    if (meter.status === 'cancelled') {
      throw new ConflictException({ code: 'METER_CANCELLED', message: 'Un compteur résilié ne peut pas recevoir de calendrier.' })
    }

    const active = await this.prisma.meterBillingSchedule.findFirst({
      where: { meterId, effectiveTo: null },
      orderBy: { effectiveFrom: 'desc' },
    })
    let effectiveFrom: Date
    let startMonth = input.startMonth
    if (active) {
      const today = day(new Date())
      if (day(active.effectiveFrom) > today) {
        throw new ConflictException({ code: 'SCHEDULE_NOT_STARTED', message: 'Un calendrier futur est déjà programmé pour ce compteur.' })
      }
      effectiveFrom = this.cycles.nextBoundary({
        startMonth: active.startMonth,
        cycleMonths: active.cycleMonths,
        effectiveFrom: active.effectiveFrom,
        after: today,
      })
      // Le nouveau cycle démarre exactement à la frontière complète du cycle précédent.
      // Son mois d'ancrage est donc dérivé, pas choisi librement par l'utilisateur.
      startMonth = effectiveFrom.getUTCMonth() + 1
    } else {
      const today = day(new Date())
      if (input.effectiveFrom) {
        effectiveFrom = day(input.effectiveFrom)
        const proposedCycle = this.cycles.generate({
          startMonth: input.startMonth,
          cycleMonths: input.cycleMonths,
          from: effectiveFrom,
          count: 1,
        })[0]
        if (proposedCycle.start.getTime() !== effectiveFrom.getTime() || effectiveFrom < today) {
          throw new ConflictException({
            code: 'INVALID_EFFECTIVE_DATE',
            message: 'La date de début doit correspondre à une frontière de cycle complète, présente ou future.',
          })
        }
      } else {
        const currentCycle = this.cycles.generate({
          startMonth: input.startMonth,
          cycleMonths: input.cycleMonths,
          from: today,
          count: 1,
        })[0]
        effectiveFrom = currentCycle.start.getTime() === today.getTime()
          ? currentCycle.start
          : currentCycle.endExclusive
      }
    }

    const created = await this.prisma.$transaction(async (tx) => {
      if (active) {
        await tx.meterBillingSchedule.update({
          where: { id: active.id },
          data: { effectiveTo: effectiveFrom },
        })
      }
      return tx.meterBillingSchedule.create({
        data: {
          meterId,
          startMonth,
          cycleMonths: input.cycleMonths,
          effectiveFrom,
          reason: input.reason ?? null,
          createdById: actorId,
        },
      })
    })
    await this.audit.log({
      actorId,
      action: active ? 'meter_billing_schedule.changed' : 'meter_billing_schedule.created',
      entityType: 'meter_billing_schedule',
      entityId: created.id,
      before: active ? { id: active.id, effectiveTo: null, startMonth: active.startMonth, cycleMonths: active.cycleMonths } : undefined,
      after: created,
    })
    return created
  }

  async detectMissingInvoices(now = new Date()) {
    const settings = await this.prisma.appSetting.findUnique({ where: { key: 'sonede.billing_alert_delay_days' } })
    const rawDelay = settings?.value
    const delayDays = typeof rawDelay === 'number' && Number.isInteger(rawDelay) && rawDelay >= 0 && rawDelay <= 365
      ? rawDelay
      : 30
    const schedules = await this.prisma.meterBillingSchedule.findMany({
      where: { effectiveFrom: { lte: day(now) } },
      include: { meter: { select: { id: true, status: true, deletedAt: true } } },
    })
    let created = 0
    for (const schedule of schedules) {
      if (schedule.meter.status !== 'active' || schedule.meter.deletedAt) continue
      const cycles = this.cycles.generate({
        startMonth: schedule.startMonth,
        cycleMonths: schedule.cycleMonths,
        from: schedule.effectiveFrom,
        count: Math.min(1200, Math.max(1, Math.ceil(((now.getUTCFullYear() - schedule.effectiveFrom.getUTCFullYear()) * 12 + now.getUTCMonth() - schedule.effectiveFrom.getUTCMonth()) / schedule.cycleMonths) + 2)),
      })
      for (const cycle of cycles) {
        if (schedule.effectiveTo && cycle.start >= schedule.effectiveTo) break
        if (cycle.endExclusive > day(now)) break
        const alertDate = this.cycles.addDays(cycle.endExclusive, delayDays)
        if (day(now) < alertDate) continue
        const invoice = await this.prisma.invoice.findFirst({
          where: {
            meterId: schedule.meterId,
            deletedAt: null,
            periodStart: cycle.start,
            periodEnd: cycle.endExclusive,
          },
          select: { id: true },
        })
        if (invoice) continue
        const result = await this.prisma.billingAlert.createMany({
          data: [{
            meterId: schedule.meterId,
            scheduleId: schedule.id,
            expectedPeriodStart: cycle.start,
            expectedPeriodEnd: cycle.endExclusive,
            alertDate,
          }],
          skipDuplicates: true,
        })
        created += result.count
      }
    }
    return { created, delayDays }
  }

  async listAlerts(meterId?: string) {
    return this.prisma.billingAlert.findMany({
      where: meterId ? { meterId } : undefined,
      include: { meter: { select: { id: true, code: true, sonedeNumber: true } } },
      orderBy: [{ alertDate: 'desc' }, { createdAt: 'desc' }],
      take: 200,
    })
  }

}
