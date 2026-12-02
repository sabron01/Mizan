import { ForbiddenException, UnauthorizedException } from '@nestjs/common'
import type { ExecutionContext } from '@nestjs/common'
import type { ConfigService } from '@nestjs/config'
import type { Reflector } from '@nestjs/core'
import type { JwtService } from '@nestjs/jwt'

import type { PrismaService } from '../../prisma/prisma.service'
import { JwtAuthGuard } from './jwt-auth.guard'

function makeContext(request: Record<string, unknown>): ExecutionContext {
  return {
    switchToHttp: () => ({ getRequest: () => request }),
    getHandler: () => ({}),
    getClass: () => ({}),
  } as unknown as ExecutionContext
}

function makeUser(overrides: Record<string, unknown> = {}) {
  return {
    id: 'u1',
    email: 'admin@tataouine.tn',
    firstName: 'Admin',
    lastName: 'Mizan',
    locale: 'fr',
    isActive: true,
    mustChangePassword: false,
    deletedAt: null,
    roles: [
      {
        role: {
          code: 'admin',
          permissions: [{ permission: { code: 'users.read' } }],
        },
      },
    ],
    ...overrides,
  }
}

describe('JwtAuthGuard', () => {
  let guard: JwtAuthGuard
  let prisma: { user: { findFirst: jest.Mock } }
  let jwt: { verifyAsync: jest.Mock }

  beforeEach(() => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue(false),
    } as unknown as Reflector

    jwt = { verifyAsync: jest.fn().mockResolvedValue({ sub: 'u1' }) }

    const config = {
      get: jest.fn().mockReturnValue('access-secret'),
    } as unknown as ConfigService

    prisma = { user: { findFirst: jest.fn().mockResolvedValue(makeUser()) } }

    guard = new JwtAuthGuard(
      reflector,
      jwt as unknown as JwtService,
      config,
      prisma as unknown as PrismaService,
    )
  })

  it('charge les permissions et expose l’utilisateur courant', async () => {
    const request = {
      headers: { authorization: 'Bearer token' },
      path: '/api/v1/users',
    }

    await expect(guard.canActivate(makeContext(request))).resolves.toBe(true)
    expect((request as { user?: { permissions: Set<string> } }).user?.permissions).toEqual(
      new Set(['users.read']),
    )
  })

  it('refuse une requête sans jeton', async () => {
    await expect(
      guard.canActivate(makeContext({ headers: {}, path: '/api/v1/users' })),
    ).rejects.toBeInstanceOf(UnauthorizedException)
  })

  it('force le changement de mot de passe initial sur les routes métier', async () => {
    prisma.user.findFirst.mockResolvedValue(makeUser({ mustChangePassword: true }))

    try {
      await guard.canActivate(
        makeContext({ headers: { authorization: 'Bearer token' }, path: '/api/v1/users' }),
      )
      fail('une ForbiddenException était attendue')
    } catch (error) {
      expect(error).toBeInstanceOf(ForbiddenException)
      expect((error as ForbiddenException).getResponse()).toMatchObject({
        code: 'PASSWORD_CHANGE_REQUIRED',
      })
    }
  })

  it('autorise les routes de changement de mot de passe et de profil', async () => {
    prisma.user.findFirst.mockResolvedValue(makeUser({ mustChangePassword: true }))

    for (const path of ['/api/v1/auth/me', '/api/v1/auth/change-password', '/api/v1/auth/logout']) {
      await expect(
        guard.canActivate(
          makeContext({ headers: { authorization: 'Bearer token' }, path }),
        ),
      ).resolves.toBe(true)
    }
  })

  it('refuse un compte désactivé ou supprimé', async () => {
    prisma.user.findFirst.mockResolvedValue(null)

    await expect(
      guard.canActivate(
        makeContext({ headers: { authorization: 'Bearer token' }, path: '/api/v1/users' }),
      ),
    ).rejects.toBeInstanceOf(UnauthorizedException)
  })
})
