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
import { BillingPeriodsService } from './billing-periods.service'
import {
  billingPeriodSchema,
  billingPeriodStatusSchema,
  updateBillingPeriodSchema,
} from './billing-periods.schemas'

const listSchema = z.object({
  exerciseId: z.string().uuid().optional(),
  q: z.string().trim().max(120).optional(),
  status: z.enum(['open', 'closed']).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
})

@ApiTags('Périodes de facturation')
@ApiBearerAuth()
@Controller('billing-periods')
export class BillingPeriodsController {
  constructor(private readonly periods: BillingPeriodsService) {}

  @Get()
  @RequirePermissions('periods.read')
  list(@Query(new ZodPipe(listSchema)) query: z.infer<typeof listSchema>) {
    const { page, pageSize, ...where } = query
    return this.periods.list(where)
  }

  @Get(':id')
  @RequirePermissions('periods.read')
  get(@Param('id') id: string) {
    return this.periods.get(id)
  }

  @Post()
  @RequirePermissions('periods.manage')
  create(
    @Body(new ZodPipe(billingPeriodSchema)) body: z.infer<typeof billingPeriodSchema>,
    @CurrentUser() actor: RequestUser,
  ) {
    return this.periods.create(body, actor.id)
  }

  @Patch(':id')
  @RequirePermissions('periods.manage')
  update(
    @Param('id') id: string,
    @Body(new ZodPipe(updateBillingPeriodSchema)) body: z.infer<typeof updateBillingPeriodSchema>,
    @CurrentUser() actor: RequestUser,
  ) {
    return this.periods.update(id, body, actor.id)
  }

  @Patch(':id/status')
  @RequirePermissions('periods.manage')
  changeStatus(
    @Param('id') id: string,
    @Body(new ZodPipe(billingPeriodStatusSchema)) body: z.infer<typeof billingPeriodStatusSchema>,
    @CurrentUser() actor: RequestUser,
  ) {
    return this.periods.changeStatus(id, body, actor.id)
  }

  @Delete(':id')
  @RequirePermissions('periods.manage')
  remove(@Param('id') id: string, @CurrentUser() actor: RequestUser) {
    return this.periods.remove(id, actor.id)
  }
}
