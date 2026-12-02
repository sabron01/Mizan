import { Module } from '@nestjs/common'
import { ReadingsController } from './readings.controller'
import { ReadingsService } from './readings.service'
import { AuditModule } from '../audit/audit.module'

@Module({
  imports: [AuditModule],
  controllers: [ReadingsController],
  providers: [ReadingsService],
  exports: [ReadingsService],
})
export class ReadingsModule {}
