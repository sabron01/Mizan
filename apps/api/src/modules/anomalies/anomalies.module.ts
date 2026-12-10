import { Module } from '@nestjs/common'
import { AuditModule } from '../audit/audit.module'
import { AnomaliesController } from './anomalies.controller'
import { AnomaliesService } from './anomalies.service'

@Module({
  imports: [AuditModule],
  controllers: [AnomaliesController],
  providers: [AnomaliesService],
  exports: [AnomaliesService],
})
export class AnomaliesModule {}
