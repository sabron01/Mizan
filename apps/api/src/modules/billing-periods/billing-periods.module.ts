import { Module } from '@nestjs/common'
import { BillingPeriodsController } from './billing-periods.controller'
import { BillingPeriodsService } from './billing-periods.service'
import { AuditModule } from '../audit/audit.module'

@Module({
  imports: [AuditModule],
  controllers: [BillingPeriodsController],
  providers: [BillingPeriodsService],
  exports: [BillingPeriodsService],
})
export class BillingPeriodsModule {}
