import { ForbiddenException } from '@nestjs/common'
import type { ExecutionContext } from '@nestjs/common'
import type { Reflector } from '@nestjs/core'

import { PermissionsGuard } from './permissions.guard'
import type { RequestWithUser } from '../request-user'

function contextFor(user: RequestWithUser['user']): ExecutionContext {
  const request = { user, headers: {} } as RequestWithUser
  return {
    switchToHttp: () => ({ getRequest: () => request }),
    getHandler: () => ({}),
    getClass: () => ({}),
  } as unknown as ExecutionContext
}

function reflectorWith(required: string[] | undefined): Reflector {
  return { getAllAndOverride: jest.fn().mockReturnValue(required) } as unknown as Reflector
}

describe('PermissionsGuard', () => {
  it('laisse passer une route sans permission requise', () => {
    const guard = new PermissionsGuard(reflectorWith(undefined))
    expect(guard.canActivate(contextFor(undefined))).toBe(true)
  })

  it('refuse un utilisateur non authentifié', () => {
    const guard = new PermissionsGuard(reflectorWith(['users.read']))
    expect(() => guard.canActivate(contextFor(undefined))).toThrow(ForbiddenException)
  })

  it('refuse une permission manquante et la nomme', () => {
    const guard = new PermissionsGuard(reflectorWith(['users.create']))
    const context = contextFor({
      id: 'u1',
      email: 'a@b.c',
      firstName: 'A',
      lastName: 'B',
      locale: 'fr',
      roles: ['reader'],
      permissions: new Set(['users.read']),
    })

    try {
      guard.canActivate(context)
      fail('une ForbiddenException était attendue')
    } catch (error) {
      expect(error).toBeInstanceOf(ForbiddenException)
      const response = (error as ForbiddenException).getResponse() as { code: string; missing: string[] }
      expect(response.code).toBe('FORBIDDEN')
      expect(response.missing).toEqual(['users.create'])
    }
  })

  it('accepte une permission accordée', () => {
    const guard = new PermissionsGuard(reflectorWith(['users.create']))
    const context = contextFor({
      id: 'u1',
      email: 'a@b.c',
      firstName: 'A',
      lastName: 'B',
      locale: 'fr',
      roles: ['admin'],
      permissions: new Set(['users.create']),
    })

    expect(guard.canActivate(context)).toBe(true)
  })
})
