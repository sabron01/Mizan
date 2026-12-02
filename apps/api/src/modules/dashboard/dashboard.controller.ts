import { Controller, Get, Query } from '@nestjs/common'
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger'
import { z } from 'zod'

import { RequirePermissions } from '../../common/decorators/permissions.decorator'
import { ZodPipe } from '../../common/pipes/zod.pipe'
import { DashboardService } from './dashboard.service'

const seriesSchema = z.object({
  year: z.coerce.number().int().min(2000).max(2100).default(new Date().getFullYear()),
})

@ApiTags('Tableau de bord')
@ApiBearerAuth()
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboard: DashboardService) {}

  @Get('kpis')
  @RequirePermissions('reports.read')
  kpis() {
    return this.dashboard.kpis()
  }

  @Get('series')
  @RequirePermissions('reports.read')
  series(@Query(new ZodPipe(seriesSchema)) query: z.infer<typeof seriesSchema>) {
    return this.dashboard.series(query.year)
  }

  @Get('pending-validations')
  @RequirePermissions('reports.read')
  pending() {
    return this.dashboard.pendingValidations()
  }

  @Get('recent-invoices')
  @RequirePermissions('reports.read')
  recent() {
    return this.dashboard.recentInvoices()
  }
}
