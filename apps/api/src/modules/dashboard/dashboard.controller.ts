import { Controller, Get, Query, Res } from '@nestjs/common'
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger'
import { z } from 'zod'

import { RequirePermissions } from '../../common/decorators/permissions.decorator'
import { ZodPipe } from '../../common/pipes/zod.pipe'
import { DashboardService } from './dashboard.service'

const dashboardFilterSchema = z.object({
  year: z.coerce.number().int().min(2000).max(2100).optional(),
  categoryId: z.string().uuid().optional(),
})

const seriesSchema = z.object({
  year: z.coerce.number().int().min(2000).max(2100).default(new Date().getFullYear()),
  categoryId: z.string().uuid().optional(),
})

const exportSchema = seriesSchema.extend({
  locale: z.enum(['fr', 'ar']).default('fr'),
})

@ApiTags('Tableau de bord')
@ApiBearerAuth()
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboard: DashboardService) {}

  @Get('kpis')
  @RequirePermissions('reports.read')
  kpis(@Query(new ZodPipe(dashboardFilterSchema)) query: z.infer<typeof dashboardFilterSchema>) {
    return this.dashboard.kpis(query)
  }

  @Get('series')
  @RequirePermissions('reports.read')
  series(@Query(new ZodPipe(seriesSchema)) query: z.infer<typeof seriesSchema>) {
    return this.dashboard.series(query.year, query.categoryId)
  }

  @Get('export')
  @RequirePermissions('reports.export')
  async export(
    @Query(new ZodPipe(exportSchema)) query: z.infer<typeof exportSchema>,
    @Res({ passthrough: true }) res: any,
  ) {
    const csv = await this.dashboard.exportCsv(query)
    res.setHeader('Content-Type', 'text/csv; charset=utf-8')
    res.setHeader('Content-Disposition', 'attachment; filename="dashboard.csv"')
    return csv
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
