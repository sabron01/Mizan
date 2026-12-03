import { Injectable } from '@nestjs/common'
import { z } from 'zod'
import { PrismaService } from '../../prisma/prisma.service'
import { AuditService } from '../audit/audit.service'

const snapshotSchema = z.object({
  version: z.string().min(1),
  generatedAt: z.string().min(1),
  counts: z.record(z.string(), z.number()),
  data: z.record(z.string(), z.array(z.record(z.string(), z.unknown()))),
})

export type BackupSnapshot = z.infer<typeof snapshotSchema>

@Injectable()
export class BackupsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async exportSnapshot(actorId: string) {
    const tables = await this.collectTables()
    const counts = Object.fromEntries(
      Object.entries(tables).map(([name, rows]) => [name, rows.length]),
    )

    const snapshot: BackupSnapshot = {
      version: '1.0',
      generatedAt: new Date().toISOString(),
      counts,
      data: tables,
    }

    await this.audit.log({
      actorId,
      action: 'backup.exported',
      entityType: 'backup',
      entityId: snapshot.generatedAt,
      after: { version: snapshot.version, counts },
    })

    return snapshot
  }

  async list() {
    const logs = await this.prisma.auditLog.findMany({
      where: { action: 'backup.exported' },
      orderBy: { createdAt: 'desc' },
      take: 20,
      select: { id: true, createdAt: true, actorId: true, after: true },
    })
    return logs
  }

  validate(input: unknown) {
    const parsed = snapshotSchema.safeParse(input)
    if (!parsed.success) {
      return {
        valid: false,
        errors: parsed.error.issues.map((issue) => ({
          field: issue.path.join('.') || '(racine)',
          message: issue.message,
        })),
        counts: {},
      }
    }

    const snapshot = parsed.data
    const errors: Array<{ field: string; message: string }> = []
    for (const [table, rows] of Object.entries(snapshot.data)) {
      const declared = snapshot.counts[table]
      if (declared !== undefined && declared !== rows.length) {
        errors.push({
          field: `counts.${table}`,
          message: `Nombre déclaré ${declared} ≠ lignes ${rows.length}.`,
        })
      }
    }

    return {
      valid: errors.length === 0,
      errors,
      generatedAt: snapshot.generatedAt,
      version: snapshot.version,
      counts: Object.fromEntries(
        Object.entries(snapshot.data).map(([table, rows]) => [table, rows.length]),
      ),
    }
  }

  private async collectTables(): Promise<Record<string, Array<Record<string, unknown>>>> {
    const [
      places,
      meters,
      categories,
      exercises,
      periods,
      tariffs,
      readings,
      invoices,
      invoiceLines,
      sanitationRules,
      sanitationAlerts,
      reconciliationFindings,
      correspondenceTemplates,
    ] = await Promise.all([
      this.prisma.place.findMany(),
      this.prisma.meter.findMany(),
      this.prisma.meterCategory.findMany(),
      this.prisma.exercise.findMany(),
      this.prisma.billingPeriod.findMany(),
      this.prisma.tariff.findMany(),
      this.prisma.reading.findMany(),
      this.prisma.invoice.findMany(),
      this.prisma.invoiceLine.findMany(),
      this.prisma.sanitationRule.findMany(),
      this.prisma.sanitationAlert.findMany(),
      this.prisma.reconciliationFinding.findMany(),
      this.prisma.correspondenceTemplate.findMany(),
    ])

    return {
      places: places as unknown as Array<Record<string, unknown>>,
      meters: meters as unknown as Array<Record<string, unknown>>,
      categories: categories as unknown as Array<Record<string, unknown>>,
      exercises: exercises as unknown as Array<Record<string, unknown>>,
      periods: periods as unknown as Array<Record<string, unknown>>,
      tariffs: tariffs as unknown as Array<Record<string, unknown>>,
      readings: readings as unknown as Array<Record<string, unknown>>,
      invoices: invoices as unknown as Array<Record<string, unknown>>,
      invoiceLines: invoiceLines as unknown as Array<Record<string, unknown>>,
      sanitationRules: sanitationRules as unknown as Array<Record<string, unknown>>,
      sanitationAlerts: sanitationAlerts as unknown as Array<Record<string, unknown>>,
      reconciliationFindings: reconciliationFindings as unknown as Array<Record<string, unknown>>,
      correspondenceTemplates: correspondenceTemplates as unknown as Array<Record<string, unknown>>,
    }
  }
}
