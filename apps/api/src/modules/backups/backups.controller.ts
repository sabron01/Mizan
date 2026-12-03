import { Body, Controller, Get, Post } from '@nestjs/common'
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger'
import { CurrentUser } from '../../common/decorators/current-user.decorator'
import { RequirePermissions } from '../../common/decorators/permissions.decorator'
import type { RequestUser } from '../../common/request-user'
import { BackupsService } from './backups.service'

@ApiTags('Sauvegardes')
@ApiBearerAuth()
@Controller('backups')
export class BackupsController {
  constructor(private readonly backups: BackupsService) {}

  @Get()
  @RequirePermissions('backups.manage')
  list() {
    return this.backups.list()
  }

  @Get('export')
  @RequirePermissions('backups.manage')
  export(@CurrentUser() actor: RequestUser) {
    return this.backups.exportSnapshot(actor.id)
  }

  @Post('validate')
  @RequirePermissions('backups.manage')
  validate(@Body() body: unknown) {
    return this.backups.validate(body)
  }
}
