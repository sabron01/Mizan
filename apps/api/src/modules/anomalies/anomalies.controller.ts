import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common'
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger'
import { z } from 'zod'
import { CurrentUser } from '../../common/decorators/current-user.decorator'
import { RequirePermissions } from '../../common/decorators/permissions.decorator'
import { ZodPipe } from '../../common/pipes/zod.pipe'
import type { RequestUser } from '../../common/request-user'
import { AnomaliesService } from './anomalies.service'
import { createAnomalySchema, listAnomaliesSchema, transitionAnomalySchema } from './anomalies.schemas'

@ApiTags('Anomalies')
@ApiBearerAuth()
@Controller('anomalies')
export class AnomaliesController {
  constructor(private readonly anomalies: AnomaliesService) {}

  @Get()
  @RequirePermissions('anomalies.read')
  list(@Query(new ZodPipe(listAnomaliesSchema)) query: z.infer<typeof listAnomaliesSchema>) {
    return this.anomalies.list(query)
  }

  @Get(':id')
  @RequirePermissions('anomalies.read')
  get(@Param('id') id: string) {
    return this.anomalies.get(id)
  }

  @Post()
  @RequirePermissions('anomalies.update')
  create(
    @Body(new ZodPipe(createAnomalySchema)) body: z.infer<typeof createAnomalySchema>,
    @CurrentUser() actor: RequestUser,
  ) {
    return this.anomalies.create(body, actor.id)
  }

  @Post(':id/transitions')
  @RequirePermissions('anomalies.update')
  transition(
    @Param('id') id: string,
    @Body(new ZodPipe(transitionAnomalySchema)) body: z.infer<typeof transitionAnomalySchema>,
    @CurrentUser() actor: RequestUser,
  ) {
    return this.anomalies.transition(id, body, actor)
  }

  @Post(':id/validate')
  @RequirePermissions('anomalies.validate')
  validate(
    @Param('id') id: string,
    @Body(new ZodPipe(transitionAnomalySchema)) body: z.infer<typeof transitionAnomalySchema>,
    @CurrentUser() actor: RequestUser,
  ) {
    if (body.status !== 'closed') return this.anomalies.rejectTransition(id, body, actor)
    return this.anomalies.transition(id, body, actor)
  }

  @Post(':id/reject')
  @RequirePermissions('anomalies.validate')
  reject(
    @Param('id') id: string,
    @Body(new ZodPipe(transitionAnomalySchema)) body: z.infer<typeof transitionAnomalySchema>,
    @CurrentUser() actor: RequestUser,
  ) {
    return this.anomalies.transition(id, body, actor)
  }
}
