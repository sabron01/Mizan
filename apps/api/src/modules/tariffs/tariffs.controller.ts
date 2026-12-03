import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common'
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger'
import { z } from 'zod'
import { CurrentUser } from '../../common/decorators/current-user.decorator'
import { RequirePermissions } from '../../common/decorators/permissions.decorator'
import { ZodPipe } from '../../common/pipes/zod.pipe'
import type { RequestUser } from '../../common/request-user'
import { TariffsService } from './tariffs.service'
import { createTariffSchema, updateTariffSchema, listTariffsSchema } from './tariffs.schemas'

@ApiTags('Tarifs')
@ApiBearerAuth()
@Controller('tariffs')
export class TariffsController {
  constructor(private readonly tariffs: TariffsService) {}

  @Get()
  @RequirePermissions('tariffs.read')
  list(@Query(new ZodPipe(listTariffsSchema)) query: z.infer<typeof listTariffsSchema>) {
    return this.tariffs.list(query)
  }

  @Get(':id')
  @RequirePermissions('tariffs.read')
  get(@Param('id') id: string) {
    return this.tariffs.get(id)
  }

  @Post()
  @RequirePermissions('tariffs.manage')
  create(
    @Body(new ZodPipe(createTariffSchema)) body: z.infer<typeof createTariffSchema>,
    @CurrentUser() actor: RequestUser,
  ) {
    return this.tariffs.create(body, actor.id)
  }

  @Patch(':id')
  @RequirePermissions('tariffs.manage')
  update(
    @Param('id') id: string,
    @Body(new ZodPipe(updateTariffSchema)) body: z.infer<typeof updateTariffSchema>,
    @CurrentUser() actor: RequestUser,
  ) {
    return this.tariffs.update(id, body, actor.id)
  }

  @Delete(':id')
  @RequirePermissions('tariffs.manage')
  remove(@Param('id') id: string, @CurrentUser() actor: RequestUser) {
    return this.tariffs.remove(id, actor.id)
  }
}
