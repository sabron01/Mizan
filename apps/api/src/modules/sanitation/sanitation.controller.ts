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
import { SanitationService } from './sanitation.service'
import {
  sanitationAlertSchema,
  updateSanitationAlertSchema,
  listSanitationAlertsSchema,
  sanitationRuleSchema,
  updateSanitationRuleSchema,
  listSanitationRulesSchema,
  meterSanitationStatusSchema,
  listSanitationChecksSchema,
} from './sanitation.schemas'

@ApiTags('Assainissement')
@ApiBearerAuth()
@Controller('sanitation')
export class SanitationController {
  constructor(private readonly sanitation: SanitationService) {}

  // ---------- SONEDE meter status and invoice controls ----------

  @Get('meters/:meterId/status-history')
  @RequirePermissions('sanitation.read')
  listMeterStatuses(@Param('meterId') meterId: string) {
    return this.sanitation.listMeterStatuses(meterId)
  }

  @Post('meters/:meterId/status-history')
  @RequirePermissions('sanitation.update')
  createMeterStatus(
    @Param('meterId') meterId: string,
    @Body(new ZodPipe(meterSanitationStatusSchema)) body: z.infer<typeof meterSanitationStatusSchema>,
    @CurrentUser() actor: RequestUser,
  ) {
    return this.sanitation.createMeterStatus(meterId, body, actor.id)
  }

  @Get('checks')
  @RequirePermissions('sanitation.read')
  listInvoiceChecks(@Query(new ZodPipe(listSanitationChecksSchema)) query: z.infer<typeof listSanitationChecksSchema>) {
    return this.sanitation.listInvoiceChecks(query)
  }

  // ---------- Rules ----------

  @Get('rules')
  @RequirePermissions('sanitation.read')
  listRules(@Query(new ZodPipe(listSanitationRulesSchema)) query: z.infer<typeof listSanitationRulesSchema>) {
    return this.sanitation.listRules(query)
  }

  @Get('rules/:id')
  @RequirePermissions('sanitation.read')
  getRule(@Param('id') id: string) {
    return this.sanitation.getRule(id)
  }

  @Post('rules')
  @RequirePermissions('sanitation.update')
  createRule(
    @Body(new ZodPipe(sanitationRuleSchema)) body: z.infer<typeof sanitationRuleSchema>,
    @CurrentUser() actor: RequestUser,
  ) {
    return this.sanitation.createRule(body, actor.id)
  }

  @Patch('rules/:id')
  @RequirePermissions('sanitation.update')
  updateRule(
    @Param('id') id: string,
    @Body(new ZodPipe(updateSanitationRuleSchema)) body: z.infer<typeof updateSanitationRuleSchema>,
    @CurrentUser() actor: RequestUser,
  ) {
    return this.sanitation.updateRule(id, body, actor.id)
  }

  @Delete('rules/:id')
  @RequirePermissions('sanitation.update')
  deleteRule(@Param('id') id: string, @CurrentUser() actor: RequestUser) {
    return this.sanitation.deleteRule(id, actor.id)
  }

  // ---------- Alerts ----------

  @Get()
  @RequirePermissions('sanitation.read')
  listAlerts(@Query(new ZodPipe(listSanitationAlertsSchema)) query: z.infer<typeof listSanitationAlertsSchema>) {
    return this.sanitation.listAlerts(query)
  }

  @Get('totals')
  @RequirePermissions('sanitation.read')
  getTotals(@Query(new ZodPipe(listSanitationAlertsSchema)) query: z.infer<typeof listSanitationAlertsSchema>) {
    const { page, pageSize, ...filters } = query
    return this.sanitation.getAlertTotals(filters)
  }

  @Get(':id')
  @RequirePermissions('sanitation.read')
  getAlert(@Param('id') id: string) {
    return this.sanitation.getAlert(id)
  }

  @Post()
  @RequirePermissions('sanitation.update')
  createAlert(
    @Body(new ZodPipe(sanitationAlertSchema)) body: z.infer<typeof sanitationAlertSchema>,
    @CurrentUser() actor: RequestUser,
  ) {
    return this.sanitation.createAlert(body, actor.id)
  }

  @Patch(':id')
  @RequirePermissions('sanitation.update')
  updateAlert(
    @Param('id') id: string,
    @Body(new ZodPipe(updateSanitationAlertSchema)) body: z.infer<typeof updateSanitationAlertSchema>,
    @CurrentUser() actor: RequestUser,
  ) {
    return this.sanitation.updateAlert(id, body, actor.id)
  }

  @Delete(':id')
  @RequirePermissions('sanitation.update')
  deleteAlert(@Param('id') id: string, @CurrentUser() actor: RequestUser) {
    return this.sanitation.deleteAlert(id, actor.id)
  }
}
