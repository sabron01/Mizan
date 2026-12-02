import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common'
import { Reflector } from '@nestjs/core'
import { JwtService } from '@nestjs/jwt'
import { ConfigService } from '@nestjs/config'

import { PrismaService } from '../../prisma/prisma.service'
import { IS_PUBLIC_KEY } from '../decorators/public.decorator'
import type { RequestUser, RequestWithUser } from '../request-user'

export const ACCESS_COOKIE = 'mizan_at'

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ])

    const request = context.switchToHttp().getRequest<RequestWithUser>()
    const token = this.extractToken(request)

    if (!token) {
      if (isPublic) return true
      throw new UnauthorizedException({
        code: 'UNAUTHENTICATED',
        message: 'Authentification requise.',
      })
    }

    let payload: { sub?: string }
    try {
      payload = await this.jwt.verifyAsync(token, {
        secret: this.config.get<string>('JWT_ACCESS_SECRET') ?? 'dev-access-secret-change-me',
      })
    } catch {
      if (isPublic) return true
      throw new UnauthorizedException({
        code: 'UNAUTHENTICATED',
        message: 'Session expirée ou invalide.',
      })
    }

    if (!payload.sub) {
      if (isPublic) return true
      throw new UnauthorizedException({ code: 'UNAUTHENTICATED', message: 'Jeton invalide.' })
    }

    const user = await this.prisma.user.findFirst({
      where: { id: payload.sub, deletedAt: null, isActive: true },
      include: {
        roles: {
          include: {
            role: { include: { permissions: { include: { permission: true } } } },
          },
        },
      },
    })

    if (!user) {
      if (isPublic) return true
      throw new UnauthorizedException({ code: 'UNAUTHENTICATED', message: 'Compte inactif.' })
    }

    const permissions = new Set<string>()
    for (const userRole of user.roles) {
      for (const rp of userRole.role.permissions) {
        permissions.add(rp.permission.code)
      }
    }

    const requestUser: RequestUser = {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      locale: user.locale,
      roles: user.roles.map((r) => r.role.code),
      permissions,
    }
    request.user = requestUser
    return true
  }

  private extractToken(request: RequestWithUser): string | undefined {
    const header = request.headers['authorization']
    const raw = Array.isArray(header) ? header[0] : header
    if (raw?.startsWith('Bearer ')) return raw.slice(7).trim()

    const cookies = (request as unknown as { cookies?: Record<string, string> }).cookies
    return cookies?.[ACCESS_COOKIE]
  }
}
