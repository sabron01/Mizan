import { BadRequestException, Body, Controller, Get, Param, Post, Query } from '@nestjs/common'
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger'
import { z } from 'zod'
import { CurrentUser } from '../../common/decorators/current-user.decorator'
import { RequirePermissions } from '../../common/decorators/permissions.decorator'
import { ZodPipe } from '../../common/pipes/zod.pipe'
import type { RequestUser } from '../../common/request-user'
import { ReportsService } from './reports.service'
import { generateReportSchema, getReportSchema } from './reports.schemas'

@ApiTags('Rapports')
@ApiBearerAuth()
@Controller('reports')
export class ReportsController {
  constructor(private readonly reports: ReportsService) {}

  @Get('synthese')
  @RequirePermissions('reports.read')
  getSynthese(@Query() query: Record<string, unknown>) {
    return this.reports.getKpis({
      from: typeof query.from === 'string' ? query.from : undefined,
      to: typeof query.to === 'string' ? query.to : undefined,
      locale: (query.locale as 'fr' | 'ar') ?? 'fr',
    })
  }

  @Post('generate')
  @RequirePermissions('reports.export')
  generate(
    @Body(new ZodPipe(generateReportSchema)) body: z.infer<typeof generateReportSchema>,
    @CurrentUser() actor: RequestUser,
  ) {
    return this.reports.generate(body, actor.id)
  }

  @Get(':id')
  @RequirePermissions('reports.read')
  get(@Param('id') id: string) {
    const parsed = getReportSchema.safeParse({ id })
    if (!parsed.success) {
      throw new BadRequestException('VALIDATION_ERROR')
    }
    return this.reports.get(parsed.data.id)
  }
}
