import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common'
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger'
import { z } from 'zod'
import { CurrentUser } from '../../common/decorators/current-user.decorator'
import { RequirePermissions } from '../../common/decorators/permissions.decorator'
import { ZodPipe } from '../../common/pipes/zod.pipe'
import type { RequestUser } from '../../common/request-user'
import { ReconciliationService } from './reconciliation.service'
import { SonedeReconciliationService } from './sonede-reconciliation.service'
import {
  reconciliationFindingSchema,
  updateReconciliationFindingSchema,
  listReconciliationFindingsSchema,
  reconciliationThresholdSchema,
  regularizeFindingSchema,
  claimFindingSchema,
  createSonedeReconciliationRunSchema,
} from './reconciliation.schemas'

@ApiTags('Rapprochement')
@ApiBearerAuth()
@Controller('reconciliation')
export class ReconciliationController {
  constructor(
    private readonly reconciliation: ReconciliationService,
    private readonly sonedeReconciliation: SonedeReconciliationService,
  ) {}


  // ---------- SONEDE reconciliation runs ----------

  @Get('runs')
  @RequirePermissions('reconciliation.read')
  listAllSonedeRuns() {
    return this.sonedeReconciliation.listAllRuns()
  }

  @Post('runs')
  @RequirePermissions('reconciliation.update')
  createSonedeRun(
    @Body(new ZodPipe(createSonedeReconciliationRunSchema)) body: z.infer<typeof createSonedeReconciliationRunSchema>,
    @CurrentUser() actor: RequestUser,
  ) {
    return this.sonedeReconciliation.createRun(body, actor.id)
  }

  @Get('meters/:meterId/runs')
  @RequirePermissions('reconciliation.read')
  listSonedeRuns(@Param('meterId') meterId: string) {
    return this.sonedeReconciliation.listRuns(meterId)
  }

  @Get('runs/:id')
  @RequirePermissions('reconciliation.read')
  getSonedeRun(@Param('id') id: string) {
    return this.sonedeReconciliation.getRun(id)
  }

  // ---------- Findings ----------

  @Get()
  @RequirePermissions('reconciliation.read')
  listFindings(
    @Query(new ZodPipe(listReconciliationFindingsSchema)) query: z.infer<typeof listReconciliationFindingsSchema>,
  ) {
    return this.reconciliation.listFindings(query)
  }

  // ---------- Materiality threshold ----------

  @Get('threshold')
  @RequirePermissions('reconciliation.read')
  getThreshold() {
    return this.reconciliation.getMaterialityThreshold()
  }

  @Patch('threshold')
  @RequirePermissions('reconciliation.validate')
  setThreshold(
    @Body(new ZodPipe(reconciliationThresholdSchema)) body: z.infer<typeof reconciliationThresholdSchema>,
    @CurrentUser() actor: RequestUser,
  ) {
    return this.reconciliation.setMaterialityThreshold(body, actor.id)
  }

  @Get(':id')
  @RequirePermissions('reconciliation.read')
  getFinding(@Param('id') id: string) {
    return this.reconciliation.getFinding(id)
  }

  @Post()
  @RequirePermissions('reconciliation.update')
  createFinding(
    @Body(new ZodPipe(reconciliationFindingSchema)) body: z.infer<typeof reconciliationFindingSchema>,
    @CurrentUser() actor: RequestUser,
  ) {
    return this.reconciliation.createFinding(body, actor.id)
  }

  @Patch(':id')
  @RequirePermissions('reconciliation.update')
  updateFinding(
    @Param('id') id: string,
    @Body(new ZodPipe(updateReconciliationFindingSchema)) body: z.infer<typeof updateReconciliationFindingSchema>,
    @CurrentUser() actor: RequestUser,
  ) {
    return this.reconciliation.updateFinding(id, body, actor.id)
  }

  @Delete(':id')
  @RequirePermissions('reconciliation.update')
  deleteFinding(@Param('id') id: string, @CurrentUser() actor: RequestUser) {
    return this.reconciliation.deleteFinding(id, actor.id)
  }

  @Post(':id/validate')
  @RequirePermissions('reconciliation.validate')
  validate(
    @Param('id') id: string,
    @Body(new ZodPipe(updateReconciliationFindingSchema)) body: z.infer<typeof updateReconciliationFindingSchema>,
    @CurrentUser() actor: RequestUser,
  ) {
    return this.reconciliation.updateFinding(id, { status: 'validated', ...body }, actor.id)
  }

  @Get('gaps/:meterId')
  @RequirePermissions('reconciliation.read')
  computeGaps(
    @Param('meterId') meterId: string,
    @Query('periodId') periodId?: string,
  ) {
    return this.reconciliation.computeMeterGaps(meterId, periodId)
  }

  // ---------- Regularize ----------

  @Post(':id/regularize')
  @RequirePermissions('reconciliation.validate')
  regularize(
    @Param('id') id: string,
    @Body(new ZodPipe(regularizeFindingSchema)) body: z.infer<typeof regularizeFindingSchema>,
    @CurrentUser() actor: RequestUser,
  ) {
    return this.reconciliation.regularizeFinding(id, body, actor.id)
  }

  // ---------- Claim ----------

  @Post(':id/claim')
  @RequirePermissions('reconciliation.update')
  claim(
    @Param('id') id: string,
    @Body(new ZodPipe(claimFindingSchema)) body: z.infer<typeof claimFindingSchema>,
    @CurrentUser() actor: RequestUser,
  ) {
    return this.reconciliation.claimFinding(id, body, actor.id)
  }
}
