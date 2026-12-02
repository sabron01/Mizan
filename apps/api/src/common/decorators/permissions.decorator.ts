import { SetMetadata } from '@nestjs/common'
import type { PermissionCode } from '@mizan/shared'

export const PERMISSIONS_KEY = 'requiredPermissions'

/** Exige que l'utilisateur possède toutes les permissions listées. */
export const RequirePermissions = (...permissions: PermissionCode[]) =>
  SetMetadata(PERMISSIONS_KEY, permissions)
