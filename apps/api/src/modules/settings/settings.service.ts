import { Injectable } from '@nestjs/common'
import { Prisma } from '@prisma/client'
import { ORGANIZATION_AR, ORGANIZATION_FR } from '@mizan/shared'

import { PrismaService } from '../../prisma/prisma.service'
import { AuditService } from '../audit/audit.service'

export const DEFAULT_SETTINGS: Record<string, unknown> = {
  'org.name_fr': ORGANIZATION_FR,
  'org.name_ar': ORGANIZATION_AR,
  'org.default_locale': 'fr',
  'org.currency': 'TND',
  'invoice.number_prefix': 'FAC',
  'correspondence.number_prefix': 'CORR',
  'document.number_prefix': 'DOC',
  'reconciliation.threshold_amount': 0.5,
  'reconciliation.default_unit_price': 1.5,
  'sonede.billing_alert_delay_days': 30,
  'security.max_failed_logins': 5,
  'security.lock_minutes': 15,
}

@Injectable()
export class SettingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async getAll(): Promise<Record<string, unknown>> {
    const rows = await this.prisma.appSetting.findMany()
    const stored: Record<string, unknown> = {}
    for (const row of rows) stored[row.key] = row.value
    return { ...DEFAULT_SETTINGS, ...stored }
  }

  async update(values: Record<string, unknown>, actorId: string) {
    const before = await this.getAll()

    await this.prisma.$transaction(
      Object.entries(values).map(([key, value]) =>
        this.prisma.appSetting.upsert({
          where: { key },
          create: { key, value: value as Prisma.InputJsonValue, updatedBy: actorId },
          update: { value: value as Prisma.InputJsonValue, updatedBy: actorId },
        }),
      ),
    )

    await this.audit.log({
      actorId,
      action: 'settings.updated',
      entityType: 'settings',
      before,
      after: values,
    })

    return this.getAll()
  }
}
