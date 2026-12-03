import { Module } from '@nestjs/common'
import { CorrespondencesController } from './correspondences.controller'
import { CorrespondencesService } from './correspondences.service'
import { AuditModule } from '../audit/audit.module'

@Module({
  imports: [AuditModule],
  controllers: [CorrespondencesController],
  providers: [CorrespondencesService],
  exports: [CorrespondencesService],
})
export class CorrespondencesModule {}
