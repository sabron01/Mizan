import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common'
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger'
import { z } from 'zod'
import { CurrentUser } from '../../common/decorators/current-user.decorator'
import { RequirePermissions } from '../../common/decorators/permissions.decorator'
import { ZodPipe } from '../../common/pipes/zod.pipe'
import type { RequestUser } from '../../common/request-user'
import { InventoryService } from './inventory.service'
import {
  createMeterSchema,
  listSchema,
  meterLocationSchema,
  meterStatusSchema,
  updateMeterSchema,
} from './inventory.schemas'

@ApiTags('Compteurs')
@ApiBearerAuth()
@Controller('meters')
export class MetersController {
  constructor(private readonly inventory: InventoryService) {}

  @Get()
  @RequirePermissions('meters.read')
  list(@Query(new ZodPipe(listSchema)) query: z.infer<typeof listSchema>) {
    return this.inventory.listMeters(query)
  }

  @Get(':id')
  @RequirePermissions('meters.read')
  get(@Param('id') id: string) {
    return this.inventory.getMeterSheet(id)
  }

  @Post()
  @RequirePermissions('meters.create')
  create(
    @Body(new ZodPipe(createMeterSchema)) body: z.infer<typeof createMeterSchema>,
    @CurrentUser() actor: RequestUser,
  ) {
    return this.inventory.createMeter(body, actor.id)
  }

  @Patch(':id')
  @RequirePermissions('meters.update')
  update(
    @Param('id') id: string,
    @Body(new ZodPipe(updateMeterSchema)) body: z.infer<typeof updateMeterSchema>,
    @CurrentUser() actor: RequestUser,
  ) {
    return this.inventory.updateMeter(id, body, actor.id)
  }

  @Delete(':id')
  @RequirePermissions('meters.delete')
  remove(@Param('id') id: string, @CurrentUser() actor: RequestUser) {
    return this.inventory.removeMeter(id, actor.id)
  }

  @Post(':id/status')
  @RequirePermissions('meters.update')
  changeStatus(
    @Param('id') id: string,
    @Body(new ZodPipe(meterStatusSchema)) body: z.infer<typeof meterStatusSchema>,
    @CurrentUser() actor: RequestUser,
  ) {
    return this.inventory.changeMeterStatus(id, body, actor.id)
  }

  @Get(':id/history')
  @RequirePermissions('meters.read')
  history(@Param('id') id: string) {
    return this.inventory.meterHistory(id)
  }

  @Get(':id/assignments')
  @RequirePermissions('meters.read')
  assignments(@Param('id') id: string) {
    return this.inventory.meterAssignmentHistory(id)
  }

  @Patch(':id/location')
  @RequirePermissions('map.update')
  updateLocation(
    @Param('id') id: string,
    @Body(new ZodPipe(meterLocationSchema)) body: z.infer<typeof meterLocationSchema>,
    @CurrentUser() actor: RequestUser,
  ) {
    return this.inventory.updateMeterLocation(id, body, actor.id)
  }
}
