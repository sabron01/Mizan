import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common'
import { Reflector } from '@nestjs/core'

import { PERMISSIONS_KEY } from '../decorators/permissions.decorator'
import type { RequestWithUser } from '../request-user'

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<string[]>(PERMISSIONS_KEY, [
      context.getHandler(),
      context.getClass(),
    ])

    if (!required || required.length === 0) return true

    const request = context.switchToHttp().getRequest<RequestWithUser>()
    const user = request.user

    if (!user) {
      throw new ForbiddenException({ code: 'FORBIDDEN', message: 'Accès refusé.' })
    }

    const missing = required.filter((permission) => !user.permissions.has(permission))
    if (missing.length > 0) {
      throw new ForbiddenException({
        code: 'FORBIDDEN',
        message: 'Vous ne disposez pas des droits nécessaires pour cette action.',
        missing,
      })
    }

    return true
  }
}
