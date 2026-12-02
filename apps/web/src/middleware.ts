import createMiddleware from 'next-intl/middleware'
import { NextResponse, type NextRequest } from 'next/server'

import { routing } from './i18n/routing'
import { ACCESS_COOKIE, ACCESS_MAX_AGE, REFRESH_COOKIE, REFRESH_MAX_AGE } from './lib/auth-cookies'

const intlMiddleware = createMiddleware(routing)
const API_BASE = process.env.API_INTERNAL_URL ?? 'http://localhost:3001/api/v1'

interface RefreshedTokens {
  accessToken: string
  refreshToken: string
}

const BASE64_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'

/** Décodage base64url sans dépendre d'`atob` (indisponible dans certains runtimes Edge). */
function decodeBase64Url(value: string): Uint8Array {
  const input = value.replace(/-/g, '+').replace(/_/g, '/')
  const bytes: number[] = []
  let buffer = 0
  let bits = 0

  for (const char of input) {
    const index = BASE64_ALPHABET.indexOf(char)
    if (index === -1) continue
    buffer = (buffer << 6) | index
    bits += 6
    if (bits >= 8) {
      bits -= 8
      bytes.push((buffer >> bits) & 0xff)
    }
  }

  return Uint8Array.from(bytes)
}

function isExpired(token: string): boolean {
  try {
    const part = token.split('.')[1]
    if (!part) return true
    const payload = JSON.parse(new TextDecoder().decode(decodeBase64Url(part))) as { exp?: number }
    if (typeof payload.exp !== 'number') return true
    // Marge de 5 s pour éviter un jeton expirant pendant le rendu.
    return payload.exp * 1000 <= Date.now() + 5_000
  } catch {
    return true
  }
}

async function tryRefresh(refreshToken: string): Promise<RefreshedTokens | null> {
  try {
    const response = await fetch(`${API_BASE}/auth/refresh`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
      cache: 'no-store',
    })
    if (!response.ok) return null
    const data = (await response.json()) as RefreshedTokens
    if (!data.accessToken || !data.refreshToken) return null
    return data
  } catch {
    return null
  }
}

function persistTokens(response: NextResponse, tokens: RefreshedTokens): void {
  const secure = process.env.NODE_ENV === 'production'
  response.cookies.set(ACCESS_COOKIE, tokens.accessToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure,
    path: '/',
    maxAge: ACCESS_MAX_AGE,
  })
  response.cookies.set(REFRESH_COOKIE, tokens.refreshToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure,
    path: '/',
    maxAge: REFRESH_MAX_AGE,
  })
}

function clearTokens(response: NextResponse): void {
  response.cookies.delete(ACCESS_COOKIE)
  response.cookies.delete(REFRESH_COOKIE)
}

export default async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  const segments = pathname.split('/')
  const candidate = segments[1]
  const locale = (routing.locales as readonly string[]).includes(candidate)
    ? candidate
    : routing.defaultLocale
  const pathWithoutLocale = `/${segments.slice(2).join('/')}`
  const isLogin = pathWithoutLocale === '/login'

  const accessToken = request.cookies.get(ACCESS_COOKIE)?.value
  const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value

  // Jeton d'accès absent ou expiré : on tente une rotation, puis on rejoue la requête.
  // (Les composants serveur lisent les cookies de la requête : un simple Set-Cookie
  // sur la réponse ne suffirait pas pour la navigation en cours.)
  if (refreshToken && (!accessToken || isExpired(accessToken))) {
    const refreshed = await tryRefresh(refreshToken)
    if (refreshed) {
      const response = NextResponse.redirect(request.nextUrl)
      persistTokens(response, refreshed)
      return response
    }

    // Jeton de rafraîchissement invalide : session terminée.
    const url = request.nextUrl.clone()
    url.pathname = `/${locale}/login`
    url.search = ''
    const response = NextResponse.redirect(url)
    clearTokens(response)
    return response
  }

  const hasSession = Boolean(accessToken)

  if (!hasSession && !isLogin) {
    const url = request.nextUrl.clone()
    url.pathname = `/${locale}/login`
    url.search = ''
    if (pathname !== '/') url.searchParams.set('next', pathname)
    const response = NextResponse.redirect(url)
    if (!refreshToken) response.cookies.delete(REFRESH_COOKIE)
    return response
  }

  if (hasSession && isLogin) {
    const url = request.nextUrl.clone()
    url.pathname = `/${locale}/dashboard`
    url.search = ''
    return NextResponse.redirect(url)
  }

  return intlMiddleware(request)
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)'],
}
