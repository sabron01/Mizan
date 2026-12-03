import { Module } from '@nestjs/common'
import { SanitationController } from './sanitation.controller'
import { SanitationService } from './sanitation.service'
import { AuditModule } from '../audit/audit.module'

@Module({
  imports: [AuditModule],
  controllers: [SanitationController],
  providers: [SanitationService],
  exports: [SanitationService],
})
export class SanitationModule {}
