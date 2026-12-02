import { Body, Controller, Get, Param, Put } from '@nestjs/common'
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger'
import { z } from 'zod'
import { updateRolePermissionsSchema } from '@mizan/shared'

import { CurrentUser } from '../../common/decorators/current-user.decorator'
import { RequirePermissions } from '../../common/decorators/permissions.decorator'
import { ZodPipe } from '../../common/pipes/zod.pipe'
import type { RequestUser } from '../../common/request-user'
import { RolesService } from './roles.service'

@ApiTags('Rôles et permissions')
@ApiBearerAuth()
@Controller()
export class RolesController {
  constructor(private readonly roles: RolesService) {}

  @Get('roles')
  @RequirePermissions('roles.read')
  list() {
    return this.roles.list()
  }

  @Get('permissions')
  @RequirePermissions('roles.read')
  permissions() {
    return this.roles.permissionCatalog()
  }

  @Put('roles/:code/permissions')
  @RequirePermissions('roles.manage')
  updatePermissions(
    @Param('code') code: string,
    @Body(new ZodPipe(updateRolePermissionsSchema))
    body: z.infer<typeof updateRolePermissionsSchema>,
    @CurrentUser() actor: RequestUser,
  ) {
    return this.roles.updatePermissions(code, body.permissions, actor.id)
  }
}
