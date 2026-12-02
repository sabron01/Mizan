import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common'
import { PERMISSION_CATALOG, isPermissionCode } from '@mizan/shared'

import { PrismaService } from '../../prisma/prisma.service'
import { AuditService } from '../audit/audit.service'

@Injectable()
export class RolesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async list() {
    const roles = await this.prisma.role.findMany({
      include: {
        permissions: { include: { permission: true } },
        _count: { select: { users: true } },
      },
      orderBy: { code: 'asc' },
    })

    return roles.map((role) => ({
      code: role.code,
      labelFr: role.labelFr,
      labelAr: role.labelAr,
      isSystem: role.isSystem,
      userCount: role._count.users,
      permissions: role.permissions.map((p) => p.permission.code).sort(),
    }))
  }

  permissionCatalog() {
    const modules = new Map<
      string,
      { code: string; action: string; labelFr: string; labelAr: string }[]
    >()

    for (const permission of PERMISSION_CATALOG) {
      const list = modules.get(permission.module) ?? []
      list.push({
        code: permission.code,
        action: permission.action,
        labelFr: permission.labelFr,
        labelAr: permission.labelAr,
      })
      modules.set(permission.module, list)
    }

    return [...modules.entries()].map(([module, permissions]) => ({
      module,
      permissions,
    }))
  }

  async updatePermissions(code: string, permissionCodes: string[], actorId: string) {
    const role = await this.prisma.role.findUnique({
      where: { code },
      include: { permissions: { include: { permission: true } } },
    })
    if (!role) {
      throw new NotFoundException({ code: 'NOT_FOUND', message: 'Rôle introuvable.' })
    }

    const uniqueCodes = [...new Set(permissionCodes)]

    // Garde-fou : sans cette permission, plus personne ne pourrait éditer la matrice.
    if (code === 'admin' && !uniqueCodes.includes('roles.manage')) {
      throw new ForbiddenException({
        code: 'ADMIN_MATRIX_PROTECTED',
        message:
          "Le rôle Administrateur doit conserver la permission « Gérer les rôles » pour éviter un verrouillage de l'administration.",
      })
    }

    const unknown = uniqueCodes.filter((p) => !isPermissionCode(p))
    if (unknown.length > 0) {
      throw new BadRequestException({
        code: 'INVALID_PERMISSION',
        message: 'Permissions inconnues.',
        errors: unknown.map((value) => ({ field: 'permissions', code: 'UNKNOWN', message: value })),
      })
    }

    const permissions = await this.prisma.permission.findMany({
      where: { code: { in: uniqueCodes } },
    })

    const before = role.permissions.map((p) => p.permission.code).sort()

    await this.prisma.$transaction(async (tx) => {
      await tx.rolePermission.deleteMany({ where: { roleId: role.id } })
      if (permissions.length > 0) {
        await tx.rolePermission.createMany({
          data: permissions.map((permission) => ({
            roleId: role.id,
            permissionId: permission.id,
          })),
        })
      }
    })

    await this.audit.log({
      actorId,
      action: 'role.permissions_updated',
      entityType: 'role',
      entityId: role.id,
      before: { permissions: before },
      after: { permissions: [...uniqueCodes].sort() },
    })

    return this.list()
  }
}
