import { Module } from '@nestjs/common'
import { TrashController } from './trash.controller'
import { TrashService } from './trash.service'
import { AuditModule } from '../audit/audit.module'

@Module({
  imports: [AuditModule],
  controllers: [TrashController],
  providers: [TrashService],
  exports: [TrashService],
})
export class TrashModule {}
