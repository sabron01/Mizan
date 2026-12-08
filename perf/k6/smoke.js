import http from 'k6/http'
import { check, sleep } from 'k6'
import { Rate } from 'k6/metrics'

const BASE = __ENV.API_BASE_URL || 'http://localhost:3001/api/v1'
const EMAIL = __ENV.MIZAN_EMAIL || 'lecture@tataouine.tn'
const PASSWORD = __ENV.MIZAN_PASSWORD || 'Mizan@2026!+'

const errorRate = new Rate('errors')

export const options = {
  stages: [
    { duration: '30s', target: 5 },
    { duration: '1m', target: 20 },
    { duration: '30s', target: 0 },
  ],
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<800'],
    errors: ['rate<0.01'],
  },
}

export function setup() {
  const response = http.post(
    `${BASE}/auth/login`,
    JSON.stringify({ email: EMAIL, password: PASSWORD, locale: 'fr' }),
    { headers: { 'content-type': 'application/json' } },
  )
  const ok = check(response, {
    'login retourne 200': (res) => res.status === 200,
  })
  if (!ok) {
    throw new Error(`Connexion impossible (${response.status}) : ${response.body}`)
  }
  return { token: response.json('accessToken') }
}

const readEndpoints = [
  '/meters?pageSize=50',
  '/invoices?pageSize=50',
  '/dashboard/kpis',
  '/dashboard/series',
  '/map/meters?pageSize=50',
  '/reports/synthese',
]

export default function (data) {
  const headers = {
    authorization: `Bearer ${data.token}`,
    'content-type': 'application/json',
  }

  const endpoint = readEndpoints[(Math.floor(Math.random() * readEndpoints.length))]
  const response = http.get(`${BASE}${endpoint}`, { headers })
  const ok = check(response, {
    'lecture retourne 200': (res) => res.status === 200,
    'latence < 800 ms': (res) => res.timings.duration < 800,
  })
  errorRate.add(!ok)
  sleep(1)
}
