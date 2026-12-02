import {
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { JwtService } from '@nestjs/jwt'
import { Prisma } from '@prisma/client'
import { hash, verify } from '@node-rs/argon2'
import { createHash, randomUUID } from 'node:crypto'

import { PrismaService } from '../../prisma/prisma.service'
import { AuditService } from '../audit/audit.service'
import type { ChangePasswordInput, LoginInput, UpdateProfileInput } from './auth.types'

const MAX_FAILED_LOGINS = 5
const LOCK_MINUTES = 15

type UserWithRoles = Prisma.UserGetPayload<{
  include: {
    roles: {
      include: {
        role: {
          include: {
            permissions: { include: { permission: true } }
          }
        }
      }
    }
  }
}>

export interface UserProfile {
  id: string
  email: string
  firstName: string
  lastName: string
  phone: string | null
  locale: 'fr' | 'ar'
  mustChangePassword: boolean
  roles: string[]
  permissions: string[]
}

export interface AuthTokens {
  accessToken: string
  refreshToken: string
  expiresIn: number
  user: UserProfile
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly audit: AuditService,
  ) {}

  private get accessSecret() {
    return this.config.get<string>('JWT_ACCESS_SECRET') ?? 'dev-access-secret-change-me'
  }

  private get refreshSecret() {
    return this.config.get<string>('JWT_REFRESH_SECRET') ?? 'dev-refresh-secret-change-me'
  }

  private get accessTtl(): number {
    return Number(this.config.get<string>('JWT_ACCESS_TTL') ?? 900)
  }

  private get refreshTtl(): number {
    return Number(this.config.get<string>('JWT_REFRESH_TTL') ?? 604_800)
  }

  async login(input: LoginInput, ip?: string, userAgent?: string): Promise<AuthTokens> {
    const user = await this.prisma.user.findUnique({
      where: { email: input.email },
      include: {
        roles: {
          include: { role: { include: { permissions: { include: { permission: true } } } } },
        },
      },
    })

    if (!user || user.deletedAt) {
      throw new UnauthorizedException({
        code: 'INVALID_CREDENTIALS',
        message: 'Email ou mot de passe incorrect.',
      })
    }

    if (!user.isActive) {
      throw new ForbiddenException({
        code: 'ACCOUNT_DISABLED',
        message: 'Ce compte est désactivé. Contactez un administrateur.',
      })
    }

    if (user.lockedUntil && user.lockedUntil.getTime() > Date.now()) {
      const minutes = Math.max(1, Math.ceil((user.lockedUntil.getTime() - Date.now()) / 60_000))
      throw new ForbiddenException({
        code: 'ACCOUNT_LOCKED',
        message: `Compte temporairement verrouillé. Réessayez dans ${minutes} minute(s).`,
      })
    }

    let passwordValid = false
    try {
      passwordValid = await verify(user.passwordHash, input.password)
    } catch {
      passwordValid = false
    }

    if (!passwordValid) {
      const failedLoginCount = user.failedLoginCount + 1
      await this.prisma.user.update({
        where: { id: user.id },
        data: {
          failedLoginCount,
          ...(failedLoginCount >= MAX_FAILED_LOGINS
            ? { lockedUntil: new Date(Date.now() + LOCK_MINUTES * 60_000), failedLoginCount: 0 }
            : {}),
        },
      })
      await this.audit.log({
        actorId: user.id,
        action: 'auth.login_failed',
        entityType: 'user',
        entityId: user.id,
        ip,
        userAgent,
      })
      throw new UnauthorizedException({
        code: 'INVALID_CREDENTIALS',
        message: 'Email ou mot de passe incorrect.',
      })
    }

    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date(), failedLoginCount: 0, lockedUntil: null },
    })

    await this.audit.log({
      actorId: user.id,
      action: 'auth.login',
      entityType: 'user',
      entityId: user.id,
      ip,
      userAgent,
    })

    const tokens = await this.issueTokens(user, ip, userAgent)
    return tokens
  }

  async refresh(refreshToken: string, ip?: string, userAgent?: string): Promise<AuthTokens> {
    let payload: { sub?: string; jti?: string }
    try {
      payload = await this.jwt.verifyAsync(refreshToken, { secret: this.refreshSecret })
    } catch {
      throw new UnauthorizedException({
        code: 'INVALID_REFRESH_TOKEN',
        message: 'Session expirée, veuillez vous reconnecter.',
      })
    }

    if (!payload.sub || !payload.jti) {
      throw new UnauthorizedException({ code: 'INVALID_REFRESH_TOKEN', message: 'Jeton invalide.' })
    }

    const stored = await this.prisma.refreshToken.findUnique({ where: { id: payload.jti } })
    const expectedHash = this.sha256(refreshToken)

    if (
      !stored ||
      stored.revokedAt ||
      stored.expiresAt.getTime() < Date.now() ||
      stored.tokenHash !== expectedHash
    ) {
      throw new UnauthorizedException({
        code: 'INVALID_REFRESH_TOKEN',
        message: 'Session expirée, veuillez vous reconnecter.',
      })
    }

    await this.prisma.refreshToken.update({
      where: { id: stored.id },
      data: { revokedAt: new Date() },
    })

    const user = await this.prisma.user.findFirst({
      where: { id: payload.sub, deletedAt: null, isActive: true },
      include: {
        roles: {
          include: { role: { include: { permissions: { include: { permission: true } } } } },
        },
      },
    })

    if (!user) {
      throw new UnauthorizedException({ code: 'ACCOUNT_DISABLED', message: 'Compte inactif.' })
    }

    return this.issueTokens(user, ip, userAgent)
  }

  async logout(refreshToken: string | undefined, actorId?: string): Promise<void> {
    if (refreshToken) {
      try {
        const payload = await this.jwt.verifyAsync<{ jti?: string }>(refreshToken, {
          secret: this.refreshSecret,
        })
        if (payload.jti) {
          await this.prisma.refreshToken.updateMany({
            where: { id: payload.jti, revokedAt: null },
            data: { revokedAt: new Date() },
          })
        }
      } catch {
        // Déconnexion silencieuse : le jeton est déjà invalide.
      }
    }

    if (actorId) {
      await this.audit.log({
        actorId,
        action: 'auth.logout',
        entityType: 'user',
        entityId: actorId,
      })
    }
  }

  async getProfile(userId: string): Promise<UserProfile> {
    const user = await this.prisma.user.findFirst({
      where: { id: userId, deletedAt: null },
      include: {
        roles: {
          include: { role: { include: { permissions: { include: { permission: true } } } } },
        },
      },
    })

    if (!user) {
      throw new UnauthorizedException({ code: 'UNAUTHENTICATED', message: 'Compte introuvable.' })
    }

    return this.buildProfile(user)
  }

  async updateProfile(userId: string, input: UpdateProfileInput): Promise<UserProfile> {
    await this.prisma.user.update({
      where: { id: userId },
      data: {
        ...(input.firstName !== undefined ? { firstName: input.firstName } : {}),
        ...(input.lastName !== undefined ? { lastName: input.lastName } : {}),
        ...(input.phone !== undefined ? { phone: input.phone } : {}),
        ...(input.locale !== undefined ? { locale: input.locale } : {}),
      },
    })
    return this.getProfile(userId)
  }

  async changePassword(userId: string, input: ChangePasswordInput): Promise<void> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } })
    if (!user) {
      throw new UnauthorizedException({ code: 'UNAUTHENTICATED', message: 'Compte introuvable.' })
    }

    const valid = await verify(user.passwordHash, input.currentPassword).catch(() => false)
    if (!valid) {
      throw new ForbiddenException({
        code: 'INVALID_PASSWORD',
        message: 'Le mot de passe actuel est incorrect.',
      })
    }

    const passwordHash = await hash(input.newPassword)
    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: userId },
        data: { passwordHash, mustChangePassword: false },
      }),
      this.prisma.refreshToken.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    ])

    await this.audit.log({
      actorId: userId,
      action: 'auth.password_changed',
      entityType: 'user',
      entityId: userId,
    })
  }

  private async issueTokens(
    user: UserWithRoles,
    ip?: string,
    userAgent?: string,
  ): Promise<AuthTokens> {
    const accessToken = await this.jwt.signAsync(
      { sub: user.id, email: user.email },
      { secret: this.accessSecret, expiresIn: this.accessTtl },
    )

    const jti = randomUUID()
    const refreshToken = await this.jwt.signAsync(
      { sub: user.id, jti },
      { secret: this.refreshSecret, expiresIn: this.refreshTtl },
    )

    await this.prisma.refreshToken.create({
      data: {
        id: jti,
        userId: user.id,
        tokenHash: this.sha256(refreshToken),
        expiresAt: new Date(Date.now() + this.refreshTtl * 1000),
        ip: ip ?? null,
        userAgent: userAgent ?? null,
      },
    })

    return {
      accessToken,
      refreshToken,
      expiresIn: this.accessTtl,
      user: this.buildProfile(user),
    }
  }

  private buildProfile(user: UserWithRoles): UserProfile {
    const permissions = new Set<string>()
    for (const userRole of user.roles) {
      for (const rp of userRole.role.permissions) {
        permissions.add(rp.permission.code)
      }
    }

    return {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      phone: user.phone,
      locale: user.locale,
      mustChangePassword: user.mustChangePassword,
      roles: user.roles.map((r) => r.role.code),
      permissions: [...permissions].sort(),
    }
  }

  private sha256(value: string): string {
    return createHash('sha256').update(value).digest('hex')
  }
}
