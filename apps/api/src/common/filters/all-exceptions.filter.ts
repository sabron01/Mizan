import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common'
import { randomUUID } from 'node:crypto'
import type { Response } from 'express'

interface ErrorPayload {
  code?: string
  message?: string
  errors?: unknown
  missing?: unknown
}

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger('HTTP')

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp()
    const response = ctx.getResponse<Response>()
    const request = ctx.getRequest<{ url: string; headers: Record<string, string> }>()

    const status =
      exception instanceof HttpException ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR

    const traceId =
      (Array.isArray(request.headers['x-request-id'])
        ? request.headers['x-request-id'][0]
        : request.headers['x-request-id']) ?? randomUUID()

    let code = 'INTERNAL_ERROR'
    let message = 'Une erreur interne est survenue.'
    let errors: unknown
    let missing: unknown

    if (exception instanceof HttpException) {
      const body = exception.getResponse()
      if (typeof body === 'string') {
        message = body
        code = this.defaultCode(status)
      } else if (body && typeof body === 'object') {
        const payload = body as ErrorPayload & { error?: string; statusCode?: number }
        code = payload.code ?? this.defaultCode(status)
        message = payload.message ?? payload.error ?? message
        errors = payload.errors
        missing = payload.missing
      }
    } else if (exception instanceof Error) {
      message = exception.message
      this.logger.error(exception.message, exception.stack)
    }

    if (status >= 500) {
      this.logger.error(`${request.url} → ${status} ${message}`)
    }

    response.status(status).json({
      statusCode: status,
      code,
      title: this.title(status),
      detail: message,
      instance: request.url,
      traceId,
      ...(errors ? { errors } : {}),
      ...(missing ? { missing } : {}),
      timestamp: new Date().toISOString(),
    })
  }

  private defaultCode(status: number): string {
    const map: Record<number, string> = {
      400: 'VALIDATION_ERROR',
      401: 'UNAUTHENTICATED',
      403: 'FORBIDDEN',
      404: 'NOT_FOUND',
      409: 'CONFLICT',
      422: 'VALIDATION_ERROR',
      429: 'RATE_LIMITED',
    }
    return map[status] ?? (status >= 500 ? 'INTERNAL_ERROR' : 'ERROR')
  }

  private title(status: number): string {
    const map: Record<number, string> = {
      400: 'Requête invalide',
      401: 'Non authentifié',
      403: 'Accès refusé',
      404: 'Introuvable',
      409: 'Conflit',
      422: 'Validation échouée',
      429: 'Trop de requêtes',
      500: 'Erreur interne',
    }
    return map[status] ?? 'Erreur'
  }
}
