import { Module } from '@nestjs/common'
import { AuditModule } from '../audit/audit.module'
import { BillingAlertsController, MeterBillingSchedulesController } from './meter-billing-schedules.controller'
import { BillingCycleService } from './billing-cycle.service'
import { MeterBillingSchedulesService } from './meter-billing-schedules.service'
import { BillingAlertScheduler } from './billing-alert.scheduler'

@Module({
  imports: [AuditModule],
  controllers: [MeterBillingSchedulesController, BillingAlertsController],
  providers: [MeterBillingSchedulesService, BillingCycleService, BillingAlertScheduler],
  exports: [MeterBillingSchedulesService, BillingCycleService],
})
export class MeterBillingSchedulesModule {}
