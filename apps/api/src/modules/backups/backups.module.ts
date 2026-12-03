import { Module } from '@nestjs/common'
import { BackupsController } from './backups.controller'
import { BackupsService } from './backups.service'
import { AuditModule } from '../audit/audit.module'

@Module({
  imports: [AuditModule],
  controllers: [BackupsController],
  providers: [BackupsService],
  exports: [BackupsService],
})
export class BackupsModule {}
