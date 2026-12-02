import { AsyncLocalStorage } from 'node:async_hooks'
import { randomUUID } from 'node:crypto'
import type { NextFunction, Request, Response } from 'express'

export interface RequestContext {
  ip: string | null
  userAgent: string | null
  requestId: string
}

const storage = new AsyncLocalStorage<RequestContext>()

function headerValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value
}

/**
 * Capture l'IP, l'agent utilisateur et l'identifiant de requête pour le journal
 * d'audit, sans avoir à les faire transiter dans chaque contrôleur.
 */
export function requestContextMiddleware() {
  return (request: Request, response: Response, next: NextFunction): void => {
    const forwarded = headerValue(request.headers['x-forwarded-for'])
    const ip =
      forwarded?.split(',')[0]?.trim() ||
      request.ip ||
      request.socket.remoteAddress ||
      null
    const userAgent = headerValue(request.headers['user-agent']) ?? null
    const requestId = headerValue(request.headers['x-request-id']) ?? randomUUID()

    // Le filtre d'exceptions et les journaux réutilisent le même identifiant.
    request.headers['x-request-id'] = requestId
    response.setHeader('x-request-id', requestId)

    storage.run({ ip, userAgent, requestId }, next)
  }
}

export function currentRequestContext(): RequestContext | undefined {
  return storage.getStore()
}
