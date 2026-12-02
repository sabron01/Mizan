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
import { ReadingsService } from './readings.service'
import {
  readingSchema,
  updateReadingSchema,
  listReadingsSchema,
} from './readings.schemas'

@ApiTags('Relevés')
@ApiBearerAuth()
@Controller('readings')
export class ReadingsController {
  constructor(private readonly readings: ReadingsService) {}

  @Get()
  @RequirePermissions('readings.read')
  list(@Query(new ZodPipe(listReadingsSchema)) query: z.infer<typeof listReadingsSchema>) {
    return this.readings.list(query)
  }

  @Get('inconsistencies/:meterId')
  @RequirePermissions('readings.read')
  inconsistencies(@Param('meterId') meterId: string) {
    return this.readings.getInconsistencies(meterId)
  }

  @Get(':id')
  @RequirePermissions('readings.read')
  get(@Param('id') id: string) {
    return this.readings.get(id)
  }

  @Post()
  @RequirePermissions('readings.create')
  create(
    @Body(new ZodPipe(readingSchema)) body: z.infer<typeof readingSchema>,
    @CurrentUser() actor: RequestUser,
  ) {
    return this.readings.create(body, actor.id)
  }

  @Patch(':id')
  @RequirePermissions('readings.update')
  update(
    @Param('id') id: string,
    @Body(new ZodPipe(updateReadingSchema)) body: z.infer<typeof updateReadingSchema>,
    @CurrentUser() actor: RequestUser,
  ) {
    return this.readings.update(id, body, actor.id)
  }

  @Delete(':id')
  @RequirePermissions('readings.delete')
  remove(@Param('id') id: string, @CurrentUser() actor: RequestUser) {
    return this.readings.remove(id, actor.id)
  }
}
