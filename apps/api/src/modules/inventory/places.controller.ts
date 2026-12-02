import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common'
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger'
import { z } from 'zod'
import { CurrentUser } from '../../common/decorators/current-user.decorator'
import { RequirePermissions } from '../../common/decorators/permissions.decorator'
import { ZodPipe } from '../../common/pipes/zod.pipe'
import type { RequestUser } from '../../common/request-user'
import { InventoryService } from './inventory.service'
import { createPlaceSchema, listSchema, updatePlaceSchema } from './inventory.schemas'

@ApiTags('Lieux')
@ApiBearerAuth()
@Controller('places')
export class PlacesController {
  constructor(private readonly inventory: InventoryService) {}

  @Get()
  @RequirePermissions('places.read')
  list(@Query(new ZodPipe(listSchema)) query: z.infer<typeof listSchema>) {
    return this.inventory.listPlaces(query)
  }

  @Get(':id')
  @RequirePermissions('places.read')
  get(@Param('id') id: string) {
    return this.inventory.getPlace(id)
  }

  @Post()
  @RequirePermissions('places.create')
  create(
    @Body(new ZodPipe(createPlaceSchema)) body: z.infer<typeof createPlaceSchema>,
    @CurrentUser() actor: RequestUser,
  ) {
    return this.inventory.createPlace(body, actor.id)
  }

  @Patch(':id')
  @RequirePermissions('places.update')
  update(
    @Param('id') id: string,
    @Body(new ZodPipe(updatePlaceSchema)) body: z.infer<typeof updatePlaceSchema>,
    @CurrentUser() actor: RequestUser,
  ) {
    return this.inventory.updatePlace(id, body, actor.id)
  }

  @Delete(':id')
  @RequirePermissions('places.delete')
  remove(@Param('id') id: string, @CurrentUser() actor: RequestUser) {
    return this.inventory.removePlace(id, actor.id)
  }

  @Get(':id/meters')
  @RequirePermissions('meters.read')
  meters(@Param('id') id: string) {
    return this.inventory.listPlaceMeters(id)
  }
}
