import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common'
import { Prisma } from '@prisma/client'
import { hash } from '@node-rs/argon2'
import { randomBytes } from 'node:crypto'

import { PrismaService } from '../../prisma/prisma.service'
import { AuditService } from '../audit/audit.service'

const userInclude = {
  roles: { include: { role: true } },
} satisfies Prisma.UserInclude

type UserWithRoles = Prisma.UserGetPayload<{ include: typeof userInclude }>

export interface UserDto {
  id: string
  email: string
  firstName: string
  lastName: string
  phone: string | null
  locale: string
  isActive: boolean
  mustChangePassword: boolean
  failedLoginCount: number
  lockedUntil: Date | null
  lastLoginAt: Date | null
  createdAt: Date
  roles: { code: string; labelFr: string; labelAr: string }[]
}

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async list(params: { page: number; pageSize: number; q?: string; role?: string; active?: boolean }) {
    const where: Prisma.UserWhereInput = {
      deletedAt: null,
      ...(params.q
        ? {
            OR: [
              { email: { contains: params.q, mode: 'insensitive' } },
              { firstName: { contains: params.q, mode: 'insensitive' } },
              { lastName: { contains: params.q, mode: 'insensitive' } },
            ],
          }
        : {}),
      ...(params.role ? { roles: { some: { role: { code: params.role } } } } : {}),
      ...(params.active !== undefined ? { isActive: params.active } : {}),
    }

    const [data, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        where,
        include: userInclude,
        orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
        skip: (params.page - 1) * params.pageSize,
        take: params.pageSize,
      }),
      this.prisma.user.count({ where }),
    ])

    return {
      data: data.map((u) => this.toDto(u)),
      meta: {
        page: params.page,
        pageSize: params.pageSize,
        total,
        totalPages: Math.max(1, Math.ceil(total / params.pageSize)),
      },
    }
  }

  async get(id: string): Promise<UserDto> {
    const user = await this.prisma.user.findFirst({
      where: { id, deletedAt: null },
      include: userInclude,
    })
    if (!user) throw new NotFoundException({ code: 'NOT_FOUND', message: 'Utilisateur introuvable.' })
    return this.toDto(user)
  }

  async create(
    input: {
      email: string
      firstName: string
      lastName: string
      phone?: string | null
      locale: 'fr' | 'ar'
      password: string
      roles: string[]
    },
    actorId: string,
  ): Promise<UserDto> {
    const existing = await this.prisma.user.findUnique({ where: { email: input.email } })
    if (existing) {
      throw new ConflictException({
        code: 'DUPLICATE',
        message: 'Un compte existe déjà avec cet email.',
      })
    }

    const roles = await this.resolveRoles(input.roles)
    const passwordHash = await hash(input.password)

    const user = await this.prisma.user.create({
      data: {
        email: input.email,
        firstName: input.firstName,
        lastName: input.lastName,
        phone: input.phone ?? null,
        locale: input.locale,
        passwordHash,
        mustChangePassword: true,
        roles: { create: roles.map((role) => ({ roleId: role.id })) },
      },
      include: userInclude,
    })

    await this.audit.log({
      actorId,
      action: 'user.created',
      entityType: 'user',
      entityId: user.id,
      after: { email: user.email, roles: input.roles },
    })

    return this.toDto(user)
  }

  async update(
    id: string,
    input: {
      firstName?: string
      lastName?: string
      phone?: string | null
      locale?: 'fr' | 'ar'
      isActive?: boolean
      roles?: string[]
    },
    actorId: string,
  ): Promise<UserDto> {
    const existing = await this.prisma.user.findFirst({ where: { id, deletedAt: null }, include: userInclude })
    if (!existing) throw new NotFoundException({ code: 'NOT_FOUND', message: 'Utilisateur introuvable.' })

    if (id === actorId && input.isActive === false) {
      throw new ForbiddenException({
        code: 'CANNOT_DISABLE_SELF',
        message: 'Vous ne pouvez pas désactiver votre propre compte.',
      })
    }

    const currentlyAdmin = this.hasRole(existing, 'admin')
    const losesAdmin = Boolean(
      currentlyAdmin && input.roles && !input.roles.includes('admin'),
    )
    const deactivates = input.isActive === false && existing.isActive

    if ((losesAdmin || (deactivates && currentlyAdmin)) && (await this.countOtherActiveAdmins(id)) === 0) {
      throw new ForbiddenException({
        code: 'LAST_ADMIN_PROTECTED',
        message: 'Au moins un administrateur actif doit rester en fonction.',
      })
    }

    let rolesToSet: { id: string }[] | undefined
    if (input.roles) {
      rolesToSet = await this.resolveRoles(input.roles)
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id },
        data: {
          ...(input.firstName !== undefined ? { firstName: input.firstName } : {}),
          ...(input.lastName !== undefined ? { lastName: input.lastName } : {}),
          ...(input.phone !== undefined ? { phone: input.phone } : {}),
          ...(input.locale !== undefined ? { locale: input.locale } : {}),
          ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
        },
      })

      if (rolesToSet) {
        await tx.userRole.deleteMany({ where: { userId: id } })
        await tx.userRole.createMany({ data: rolesToSet.map((r) => ({ userId: id, roleId: r.id })) })
      }

      if (input.isActive === false) {
        await tx.refreshToken.updateMany({
          where: { userId: id, revokedAt: null },
          data: { revokedAt: new Date() },
        })
      }
    })

    await this.audit.log({
      actorId,
      action: 'user.updated',
      entityType: 'user',
      entityId: id,
      before: {
        firstName: existing.firstName,
        lastName: existing.lastName,
        phone: existing.phone,
        locale: existing.locale,
        isActive: existing.isActive,
        roles: existing.roles.map((r) => r.role.code),
      },
      after: {
        firstName: input.firstName ?? existing.firstName,
        lastName: input.lastName ?? existing.lastName,
        phone: input.phone !== undefined ? input.phone : existing.phone,
        locale: input.locale ?? existing.locale,
        isActive: input.isActive ?? existing.isActive,
        roles: input.roles ?? existing.roles.map((r) => r.role.code),
      },
    })

    return this.get(id)
  }

  async resetPassword(id: string, actorId: string, newPassword?: string) {
    const user = await this.prisma.user.findFirst({ where: { id, deletedAt: null } })
    if (!user) throw new NotFoundException({ code: 'NOT_FOUND', message: 'Utilisateur introuvable.' })

    const password = newPassword ?? this.generatePassword()
    const passwordHash = await hash(password)

    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id },
        data: { passwordHash, mustChangePassword: true, failedLoginCount: 0, lockedUntil: null },
      }),
      this.prisma.refreshToken.updateMany({
        where: { userId: id, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    ])

    await this.audit.log({
      actorId,
      action: 'user.password_reset',
      entityType: 'user',
      entityId: id,
    })

    return { password }
  }

  async remove(id: string, actorId: string): Promise<void> {
    const user = await this.prisma.user.findFirst({ where: { id, deletedAt: null } })
    if (!user) throw new NotFoundException({ code: 'NOT_FOUND', message: 'Utilisateur introuvable.' })

    if (id === actorId) {
      throw new ForbiddenException({
        code: 'CANNOT_DELETE_SELF',
        message: 'Vous ne pouvez pas supprimer votre propre compte.',
      })
    }

    if (
      user.isActive &&
      (await this.prisma.userRole.count({ where: { userId: id, role: { code: 'admin' } } })) > 0 &&
      (await this.countOtherActiveAdmins(id)) === 0
    ) {
      throw new ForbiddenException({
        code: 'LAST_ADMIN_PROTECTED',
        message: 'Au moins un administrateur actif doit rester en fonction.',
      })
    }

    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id },
        data: { deletedAt: new Date(), isActive: false },
      }),
      this.prisma.refreshToken.updateMany({
        where: { userId: id, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    ])

    await this.audit.log({
      actorId,
      action: 'user.deleted',
      entityType: 'user',
      entityId: id,
      before: { email: user.email },
    })
  }

  private async resolveRoles(codes: string[]) {
    const roles = await this.prisma.role.findMany({ where: { code: { in: codes } } })
    if (roles.length !== codes.length) {
      throw new ConflictException({
        code: 'INVALID_ROLE',
        message: 'Un ou plusieurs rôles sont inconnus.',
      })
    }
    return roles
  }

  private generatePassword(): string {
    return `${randomBytes(9).toString('base64url')}aA1!`
  }

  private hasRole(user: { roles: { role: { code: string } }[] }, code: string): boolean {
    return user.roles.some((userRole) => userRole.role.code === code)
  }

  private countOtherActiveAdmins(excludeUserId: string): Promise<number> {
    return this.prisma.user.count({
      where: {
        id: { not: excludeUserId },
        deletedAt: null,
        isActive: true,
        roles: { some: { role: { code: 'admin' } } },
      },
    })
  }

  private toDto(user: UserWithRoles): UserDto {
    return {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      phone: user.phone,
      locale: user.locale,
      isActive: user.isActive,
      mustChangePassword: user.mustChangePassword,
      failedLoginCount: user.failedLoginCount,
      lockedUntil: user.lockedUntil,
      lastLoginAt: user.lastLoginAt,
      createdAt: user.createdAt,
      roles: user.roles.map((r) => ({
        code: r.role.code,
        labelFr: r.role.labelFr,
        labelAr: r.role.labelAr,
      })),
    }
  }
}
