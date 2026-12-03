import { Controller, Get, Query } from '@nestjs/common'
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger'
import { z } from 'zod'
import { RequirePermissions } from '../../common/decorators/permissions.decorator'
import { ZodPipe } from '../../common/pipes/zod.pipe'
import { MapService } from './map.service'
import { listMapMetersSchema, listMapPlacesSchema } from './map.schemas'

@ApiTags('Cartographie')
@ApiBearerAuth()
@Controller('map')
export class MapController {
  constructor(private readonly map: MapService) {}

  // ---------- E13.1 - Compteurs positionnes pour la carte ----------

  @Get('meters')
  @RequirePermissions('map.read')
  listMeters(@Query(new ZodPipe(listMapMetersSchema)) query: z.infer<typeof listMapMetersSchema>) {
    return this.map.listMeters(query)
  }

  @Get('places')
  @RequirePermissions('map.read')
  listPlaces(@Query(new ZodPipe(listMapPlacesSchema)) query: z.infer<typeof listMapPlacesSchema>) {
    return this.map.listPlaces(query)
  }
}
