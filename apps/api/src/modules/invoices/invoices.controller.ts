import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Res,
} from '@nestjs/common'
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger'
import { z } from 'zod'
import { CurrentUser } from '../../common/decorators/current-user.decorator'
import { RequirePermissions } from '../../common/decorators/permissions.decorator'
import { ZodPipe } from '../../common/pipes/zod.pipe'
import type { RequestUser } from '../../common/request-user'
import { InvoicesService } from './invoices.service'
import {
  invoiceSchema,
  updateInvoiceSchema,
  invoiceStatusSchema,
  invoiceReasonSchema,
  recordPaymentSchema,
  listInvoicesSchema,
} from './invoices.schemas'

@ApiTags('Factures')
@ApiBearerAuth()
@Controller('invoices')
export class InvoicesController {
  constructor(private readonly invoices: InvoicesService) {}

  @Get()
  @RequirePermissions('invoices.read')
  list(@Query(new ZodPipe(listInvoicesSchema)) query: z.infer<typeof listInvoicesSchema>) {
    return this.invoices.list(query)
  }

  @Get('export')
  @RequirePermissions('invoices.export')
  async export(
    @Query(new ZodPipe(listInvoicesSchema)) query: z.infer<typeof listInvoicesSchema>,
    @Res({ passthrough: true }) res: any,
  ) {
    const { page, pageSize, ...filters } = query
    const csv = await this.invoices.exportCsv(filters)
    res.setHeader('Content-Type', 'text/csv; charset=utf-8')
    res.setHeader('Content-Disposition', 'attachment; filename="factures.csv"')
    return csv
  }

  @Get(':id')
  @RequirePermissions('invoices.read')
  get(@Param('id') id: string) {
    return this.invoices.get(id)
  }

  @Post()
  @RequirePermissions('invoices.create')
  create(
    @Body(new ZodPipe(invoiceSchema)) body: z.infer<typeof invoiceSchema>,
    @CurrentUser() actor: RequestUser,
  ) {
    return this.invoices.create(body, actor.id)
  }

  @Patch(':id')
  @RequirePermissions('invoices.update')
  update(
    @Param('id') id: string,
    @Body(new ZodPipe(updateInvoiceSchema)) body: z.infer<typeof updateInvoiceSchema>,
    @CurrentUser() actor: RequestUser,
  ) {
    return this.invoices.update(id, body, actor.id)
  }

  @Delete(':id')
  @RequirePermissions('invoices.delete')
  remove(@Param('id') id: string, @CurrentUser() actor: RequestUser) {
    return this.invoices.remove(id, actor.id)
  }

  @Post(':id/submit')
  @RequirePermissions('invoices.update')
  submit(@Param('id') id: string, @CurrentUser() actor: RequestUser) {
    return this.invoices.submit(id, actor.id)
  }

  @Post(':id/validate')
  @RequirePermissions('invoices.validate')
  changeStatus(
    @Param('id') id: string,
    @Body(new ZodPipe(invoiceStatusSchema)) body: z.infer<typeof invoiceStatusSchema>,
    @CurrentUser() actor: RequestUser,
  ) {
    return this.invoices.changeStatus(id, body, actor.id)
  }

  @Post(':id/dispute')
  @RequirePermissions('invoices.update')
  dispute(
    @Param('id') id: string,
    @Body(new ZodPipe(invoiceReasonSchema)) body: z.infer<typeof invoiceReasonSchema>,
    @CurrentUser() actor: RequestUser,
  ) {
    return this.invoices.changeStatus(id, { status: 'disputed', reason: body.reason }, actor.id)
  }

  @Post(':id/payments')
  @RequirePermissions('invoices.update')
  recordPayment(
    @Param('id') id: string,
    @Body(new ZodPipe(recordPaymentSchema)) body: z.infer<typeof recordPaymentSchema>,
    @CurrentUser() actor: RequestUser,
  ) {
    return this.invoices.recordPayment(id, body, actor.id)
  }

  @Post(':id/recalculate')
  @RequirePermissions('invoices.update')
  recalculate(@Param('id') id: string, @CurrentUser() actor: RequestUser) {
    return this.invoices.recalculate(id, actor.id)
  }
}
