import { Module } from '@nestjs/common'
import { ReconciliationController } from './reconciliation.controller'
import { ReconciliationService } from './reconciliation.service'
import { SonedeReconciliationService } from './sonede-reconciliation.service'
import { AuditModule } from '../audit/audit.module'

@Module({
  imports: [AuditModule],
  controllers: [ReconciliationController],
  providers: [ReconciliationService, SonedeReconciliationService],
  exports: [ReconciliationService],
})
export class ReconciliationModule {}
