import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common'
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger'
import { z } from 'zod'
import { CurrentUser } from '../../common/decorators/current-user.decorator'
import { RequirePermissions } from '../../common/decorators/permissions.decorator'
import { ZodPipe } from '../../common/pipes/zod.pipe'
import type { RequestUser } from '../../common/request-user'
import { MeterBillingSchedulesService } from './meter-billing-schedules.service'
import { createScheduleSchema, meterIdSchema, previewScheduleSchema } from './meter-billing-schedules.schemas'

@ApiTags('Calendriers individuels SONEDE')
@ApiBearerAuth()
@Controller('meters/:meterId/billing-schedules')
export class MeterBillingSchedulesController {
  constructor(private readonly schedules: MeterBillingSchedulesService) {}

  @Get()
  @RequirePermissions('meters.read')
  list(@Param('meterId', new ZodPipe(meterIdSchema)) meterId: string) {
    return this.schedules.list(meterId)
  }

  @Get('current')
  @RequirePermissions('meters.read')
  current(@Param('meterId', new ZodPipe(meterIdSchema)) meterId: string) {
    return this.schedules.current(meterId)
  }

  @Get('preview')
  @RequirePermissions('meters.read')
  preview(
    @Query(new ZodPipe(previewScheduleSchema)) query: z.infer<typeof previewScheduleSchema>,
  ) {
    return this.schedules.preview(query)
  }

  @Post()
  @RequirePermissions('periods.manage')
  create(
    @Param('meterId', new ZodPipe(meterIdSchema)) meterId: string,
    @Body(new ZodPipe(createScheduleSchema)) body: z.infer<typeof createScheduleSchema>,
    @CurrentUser() actor: RequestUser,
  ) {
    return this.schedules.create(meterId, body, actor.id)
  }
}

@ApiTags('Alertes de facturation SONEDE')
@ApiBearerAuth()
@Controller('sonede/billing-alerts')
export class BillingAlertsController {
  constructor(private readonly schedules: MeterBillingSchedulesService) {}

  @Get()
  @RequirePermissions('periods.read')
  list(@Query('meterId') meterId?: string) {
    return this.schedules.listAlerts(meterId)
  }

  /** Point d'exécution pour un ordonnanceur externe ou une tâche d'exploitation. */
  @Post('detect')
  @RequirePermissions('settings.manage')
  detect() {
    return this.schedules.detectMissingInvoices()
  }
}
