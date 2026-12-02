import { Body, Controller, Get, Put } from '@nestjs/common'
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger'
import { z } from 'zod'

import { CurrentUser } from '../../common/decorators/current-user.decorator'
import { RequirePermissions } from '../../common/decorators/permissions.decorator'
import { ZodPipe } from '../../common/pipes/zod.pipe'
import type { RequestUser } from '../../common/request-user'
import { SettingsService } from './settings.service'

const updateSchema = z.record(z.string().min(1).max(120), z.unknown())

@ApiTags('Paramètres')
@ApiBearerAuth()
@Controller('settings')
export class SettingsController {
  constructor(private readonly settings: SettingsService) {}

  @Get()
  @RequirePermissions('settings.read')
  getAll() {
    return this.settings.getAll()
  }

  @Put()
  @RequirePermissions('settings.manage')
  update(
    @Body(new ZodPipe(updateSchema)) body: z.infer<typeof updateSchema>,
    @CurrentUser() actor: RequestUser,
  ) {
    return this.settings.update(body, actor.id)
  }
}
