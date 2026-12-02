jest.mock('@node-rs/argon2', () => ({ hash: jest.fn(), verify: jest.fn() }))

import { ForbiddenException, UnauthorizedException } from '@nestjs/common'
import type { ConfigService } from '@nestjs/config'
import type { JwtService } from '@nestjs/jwt'
import { hash, verify } from '@node-rs/argon2'

import type { PrismaService } from '../../prisma/prisma.service'
import type { AuditService } from '../audit/audit.service'
import { AuthService } from './auth.service'

const verifyMock = verify as unknown as jest.Mock
const hashMock = hash as unknown as jest.Mock

function makeUser(overrides: Record<string, unknown> = {}) {
  return {
    id: 'u1',
    email: 'agent@tataouine.tn',
    passwordHash: 'stored-hash',
    firstName: 'Ali',
    lastName: 'Ben',
    phone: null,
    locale: 'fr',
    isActive: true,
    mustChangePassword: false,
    failedLoginCount: 0,
    lockedUntil: null,
    lastLoginAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null,
    roles: [],
    ...overrides,
  }
}

describe('AuthService', () => {
  let prisma: {
    user: { findUnique: jest.Mock; findFirst: jest.Mock; update: jest.Mock }
    refreshToken: { create: jest.Mock; findUnique: jest.Mock; update: jest.Mock; updateMany: jest.Mock }
    $transaction: jest.Mock
  }
  let jwt: { signAsync: jest.Mock; verifyAsync: jest.Mock }
  let audit: { log: jest.Mock }
  let service: AuthService

  beforeEach(() => {
    jest.clearAllMocks()

    prisma = {
      user: {
        findUnique: jest.fn(),
        findFirst: jest.fn(),
        update: jest.fn().mockResolvedValue({}),
      },
      refreshToken: {
        create: jest.fn().mockResolvedValue({}),
        findUnique: jest.fn(),
        update: jest.fn().mockResolvedValue({}),
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
      $transaction: jest.fn(async (operations: Promise<unknown>[]) => Promise.all(operations)),
    }

    jwt = {
      signAsync: jest.fn(async (payload: { jti?: string }) =>
        payload.jti ? `refresh.${payload.jti}` : 'access.token',
      ),
      verifyAsync: jest.fn(),
    }

    const config = {
      get: jest.fn((key: string) => {
        const values: Record<string, string> = {
          JWT_ACCESS_SECRET: 'access-secret',
          JWT_REFRESH_SECRET: 'refresh-secret',
          JWT_ACCESS_TTL: '900',
          JWT_REFRESH_TTL: '604800',
        }
        return values[key]
      }),
    } as unknown as ConfigService

    audit = { log: jest.fn().mockResolvedValue(undefined) }

    service = new AuthService(
      prisma as unknown as PrismaService,
      jwt as unknown as JwtService,
      config,
      audit as unknown as AuditService,
    )
  })

  it('verrouille le compte au 5e échec consécutif', async () => {
    prisma.user.findUnique.mockResolvedValue(makeUser({ failedLoginCount: 4 }))
    verifyMock.mockResolvedValue(false)

    await expect(
      service.login({ email: 'agent@tataouine.tn', password: 'mauvais', locale: 'fr' }),
    ).rejects.toBeInstanceOf(UnauthorizedException)

    const update = prisma.user.update.mock.calls[0][0]
    expect(update.where).toEqual({ id: 'u1' })
    expect(update.data.lockedUntil).toBeInstanceOf(Date)
    expect(update.data.lockedUntil.getTime()).toBeGreaterThan(Date.now())
    expect(audit.log).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'auth.login_failed', entityId: 'u1' }),
    )
  })

  it("n'incrémente que le compteur avant le seuil", async () => {
    prisma.user.findUnique.mockResolvedValue(makeUser({ failedLoginCount: 3 }))
    verifyMock.mockResolvedValue(false)

    await expect(
      service.login({ email: 'agent@tataouine.tn', password: 'mauvais', locale: 'fr' }),
    ).rejects.toBeInstanceOf(UnauthorizedException)

    const update = prisma.user.update.mock.calls[0][0]
    expect(update.data.failedLoginCount).toBe(4)
    expect(update.data.lockedUntil).toBeUndefined()
  })

  it('refuse la connexion pendant le verrouillage sans vérifier le mot de passe', async () => {
    prisma.user.findUnique.mockResolvedValue(
      makeUser({ lockedUntil: new Date(Date.now() + 10 * 60_000) }),
    )

    try {
      await service.login({ email: 'agent@tataouine.tn', password: 'Mizan@2026!', locale: 'fr' })
      fail('une ForbiddenException était attendue')
    } catch (error) {
      expect(error).toBeInstanceOf(ForbiddenException)
      expect((error as ForbiddenException).getResponse()).toMatchObject({ code: 'ACCOUNT_LOCKED' })
    }

    expect(verifyMock).not.toHaveBeenCalled()
  })

  it('réinitialise les compteurs et émet les jetons après une connexion réussie', async () => {
    prisma.user.findUnique.mockResolvedValue(makeUser({ failedLoginCount: 2 }))
    verifyMock.mockResolvedValue(true)

    const result = await service.login({
      email: 'agent@tataouine.tn',
      password: 'Mizan@2026!',
      locale: 'fr',
    })

    expect(result.accessToken).toBe('access.token')
    expect(result.refreshToken).toMatch(/^refresh\./)
    expect(prisma.user.update).toHaveBeenCalledWith({
      where: { id: 'u1' },
      data: { lastLoginAt: expect.any(Date), failedLoginCount: 0, lockedUntil: null },
    })
    expect(prisma.refreshToken.create).toHaveBeenCalledTimes(1)
  })

  it('révoque le jeton de rafraîchissement à la déconnexion', async () => {
    jwt.verifyAsync.mockResolvedValue({ jti: 'jti-1' })

    await service.logout('refresh-token', 'u1')

    expect(prisma.refreshToken.updateMany).toHaveBeenCalledWith({
      where: { id: 'jti-1', revokedAt: null },
      data: { revokedAt: expect.any(Date) },
    })
    expect(audit.log).toHaveBeenCalledWith(expect.objectContaining({ action: 'auth.logout' }))
  })

  it('refuse un refresh token révoqué', async () => {
    jwt.verifyAsync.mockResolvedValue({ sub: 'u1', jti: 'jti-1' })
    prisma.refreshToken.findUnique.mockResolvedValue({
      id: 'jti-1',
      revokedAt: new Date(),
      expiresAt: new Date(Date.now() + 60_000),
      tokenHash: 'hash',
    })

    await expect(service.refresh('refresh-token')).rejects.toBeInstanceOf(UnauthorizedException)
  })

  it('change le mot de passe et révoque toutes les sessions', async () => {
    prisma.user.findUnique.mockResolvedValue(makeUser())
    verifyMock.mockResolvedValue(true)
    hashMock.mockResolvedValue('new-hash')

    await service.changePassword('u1', {
      currentPassword: 'Mizan@2026!',
      newPassword: 'Nouveau@2026!',
    })

    expect(prisma.user.update).toHaveBeenCalledWith({
      where: { id: 'u1' },
      data: { passwordHash: 'new-hash', mustChangePassword: false },
    })
    expect(prisma.refreshToken.updateMany).toHaveBeenCalledWith({
      where: { userId: 'u1', revokedAt: null },
      data: { revokedAt: expect.any(Date) },
    })
    expect(audit.log).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'auth.password_changed' }),
    )
  })
})
