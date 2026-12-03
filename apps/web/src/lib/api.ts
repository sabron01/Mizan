import { cookies } from 'next/headers'
import { ACCESS_COOKIE } from './auth-cookies'

const API_BASE = process.env.API_INTERNAL_URL ?? 'http://localhost:3001/api/v1'

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly errors?: unknown,
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

async function request<T>(path: string, init: RequestInit, token?: string): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      'content-type': 'application/json',
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      ...(init.headers as Record<string, string> | undefined),
    },
    cache: 'no-store',
  })

  if (response.status === 204) return undefined as T

  const payload = (await response.json().catch(() => null)) as
    | { detail?: string; code?: string; errors?: unknown }
    | null

  if (!response.ok) {
    throw new ApiError(
      response.status,
      payload?.code ?? 'ERROR',
      payload?.detail ?? 'Une erreur est survenue.',
      payload?.errors,
    )
  }

  return payload as T
}

/** Appel authentifié : le jeton d'accès est lu dans les cookies httpOnly. */
export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const store = await cookies()
  const token = store.get(ACCESS_COOKIE)?.value
  return request<T>(path, init, token)
}

/** Appel authentifié brut (téléchargements CSV, PDF) : renvoie la réponse non parsée. */
export async function apiFetchResponse(path: string, init: RequestInit = {}): Promise<Response> {
  const store = await cookies()
  const token = store.get(ACCESS_COOKIE)?.value
  return fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      ...(init.headers as Record<string, string> | undefined),
    },
    cache: 'no-store',
  })
}

/** Appel public (connexion, rafraîchissement). */
export async function apiFetchPublic<T>(path: string, init: RequestInit = {}): Promise<T> {
  return request<T>(path, init)
}
