import { Controller, Get, Param, Post } from '@nestjs/common'
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger'
import { CurrentUser } from '../../common/decorators/current-user.decorator'
import { RequirePermissions } from '../../common/decorators/permissions.decorator'
import { ZodPipe } from '../../common/pipes/zod.pipe'
import type { RequestUser } from '../../common/request-user'
import { TrashService } from './trash.service'
import { trashEntitySchema, type TrashEntity } from './trash.schemas'

@ApiTags('Corbeille')
@ApiBearerAuth()
@Controller('trash')
export class TrashController {
  constructor(private readonly trash: TrashService) {}

  @Get()
  @RequirePermissions('trash.read')
  list() {
    return this.trash.list()
  }

  @Post(':entity/:id/restore')
  @RequirePermissions('trash.manage')
  restore(
    @Param('entity', new ZodPipe(trashEntitySchema)) entity: TrashEntity,
    @Param('id') id: string,
    @CurrentUser() actor: RequestUser,
  ) {
    return this.trash.restore(entity, id, actor.id)
  }

  @Post(':entity/:id/purge')
  @RequirePermissions('trash.manage')
  purge(
    @Param('entity', new ZodPipe(trashEntitySchema)) entity: TrashEntity,
    @Param('id') id: string,
    @CurrentUser() actor: RequestUser,
  ) {
    return this.trash.purge(entity, id, actor.id)
  }
}
