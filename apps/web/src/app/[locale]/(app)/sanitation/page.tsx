import { getTranslations } from 'next-intl/server'
import { apiFetch } from '@/lib/api'
import { getCurrentUser } from '@/lib/current-user'
import type { Paginated } from '@/lib/types'
import { formatAmount, formatDate } from '@mizan/shared'
import { Link } from '@/i18n/navigation'

interface SanitationAlertRow {
  id: string
  reasonFr: string
  reasonAr: string | null
  amount: number
  status: string
  createdAt: string
  closedAt: string | null
  invoice: { id: string; number: string; status: string }
  meter: { id: string; code: string; sonedeNumber: string | null }
  rule: { id: string; code: string; labelFr: string; labelAr: string } | null
  assigneeId: string | null
}

interface SanitationTotals {
  count: number
  claimedAmount: number
  obtainedAmount: number
  refundedAmount: number
  pendingAmount: number
}

interface SanitationCheckRow {
  invoice: { id: string; number: string; periodStart: string | null; periodEnd: string | null; sanitationAmount: number }
  meter: { id: string; code: string; sonedeNumber: string | null }
  expectedStatus: string
  hasSanitationCharge: boolean
  chargedAmount: number
  controlStatus: 'compliant' | 'missing_charge' | 'unjustified_charge' | 'manual_review'
  reason: string
}

export default async function SanitationPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>
  searchParams: Promise<{ status?: string; q?: string }>
}) {
  const { locale } = await params
  const filters = await searchParams
  const l = locale as 'fr' | 'ar'
  const t = await getTranslations('sanitation')
  const tCommon = await getTranslations('common')
  const user = await getCurrentUser()
  const canUpdate = user?.permissions.includes('sanitation.update') ?? false

  const status = filters.status ?? undefined
  const query = new URLSearchParams({ pageSize: '100' })
  if (status) query.set('status', status)
  if (filters.q?.trim()) query.set('q', filters.q.trim())

  const [alerts, totals, checks] = await Promise.all([
    apiFetch<Paginated<SanitationAlertRow>>(`/sanitation?${query}`).catch(() => null),
    apiFetch<SanitationTotals>(`/sanitation/totals?${query}`).catch(() => null),
    apiFetch<Paginated<SanitationCheckRow>>('/sanitation/checks?pageSize=100').catch(() => null),
  ])
  const rows = alerts?.data ?? []
  const checkRows = checks?.data ?? []

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-900">{t('title')}</h2>
          <p className="mt-1 text-sm text-slate-500">{t('subtitle', { count: rows.length })}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {canUpdate && (
            <Link
              href={`/${locale}/sanitation/new`}
              className="btn-primary"
            >
              {t('newAlert')}
            </Link>
          )}
        </div>
      </div>

      {totals && (
        <div className="grid gap-4 sm:grid-cols-4">
          <div className="card p-5">
            <p className="text-xs text-slate-500 uppercase">{t('count') ?? 'Alertes'}</p>
            <p className="text-lg font-semibold">{totals.count}</p>
          </div>
          <div className="card p-5">
            <p className="text-xs text-slate-500 uppercase">{t('claimedTotal')}</p>
            <p className="text-lg font-semibold text-rose-700">
              {formatAmount(totals.claimedAmount, l)}
            </p>
          </div>
          <div className="card p-5">
            <p className="text-xs text-slate-500 uppercase">{t('obtainedTotal')}</p>
            <p className="text-lg font-semibold text-emerald-700">
              {formatAmount(totals.obtainedAmount, l)}
            </p>
          </div>
          <div className="card p-5">
            <p className="text-xs text-slate-500 uppercase">{t('refundedTotal')}</p>
            <p className="text-lg font-semibold text-blue-700">
              {formatAmount(totals.refundedAmount, l)}
            </p>
          </div>
        </div>
      )}

      <section className="space-y-3">
        <div>
          <h3 className="text-base font-semibold text-slate-900">{t('controlTitle')}</h3>
          <p className="mt-1 text-sm text-slate-500">{t('controlSubtitle')}</p>
        </div>
        {!checks ? (
          <div className="card py-8 text-center text-sm text-slate-500">{t('unavailable')}</div>
        ) : checkRows.length === 0 ? (
          <div className="card py-8 text-center text-sm text-slate-500">{t('controlEmpty')}</div>
        ) : (
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead><tr>
                  <th className="th">{t('invoice')}</th>
                  <th className="th">{t('meter')}</th>
                  <th className="th">{t('period')}</th>
                  <th className="th">{t('expectedStatus')}</th>
                  <th className="th text-end">{t('amount')}</th>
                  <th className="th">{t('controlStatus')}</th>
                  <th className="th">{t('reason')}</th>
                </tr></thead>
                <tbody>
                  {checkRows.map((check) => (
                    <tr key={check.invoice.id}>
                      <td className="td font-medium">{check.invoice.number}</td>
                      <td className="td"><Link href={`/${locale}/sanitation/meters/${check.meter.id}`} className="text-sky-700 hover:underline">{check.meter.code}</Link></td>
                      <td className="td text-xs">{check.invoice.periodStart && check.invoice.periodEnd
                        ? `${formatDate(check.invoice.periodStart, l)} – ${formatDate(check.invoice.periodEnd, l)}`
                        : '—'}</td>
                      <td className="td">{t(`meterStatus_${check.expectedStatus}`) ?? check.expectedStatus}</td>
                      <td className="td text-end">{formatAmount(check.chargedAmount, l)}</td>
                      <td className="td">
                        <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${checkColor(check.controlStatus)}`}>
                          {t(`control_${check.controlStatus}`) ?? check.controlStatus}
                        </span>
                      </td>
                      <td className="td text-xs text-slate-600">{check.reason}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      {!alerts ? (
        <div className="card py-12 text-center text-sm text-slate-500">{t('unavailable')}</div>
      ) : rows.length === 0 ? (
        <div className="card flex flex-col items-center gap-3 py-16 text-center">
          <p className="text-sm text-slate-500">{t('empty')}</p>
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  <th className="th">{t('invoice')}</th>
                  <th className="th">{t('meter')}</th>
                  <th className="th">{t('rule')}</th>
                  <th className="th">{t('reason')}</th>
                  <th className="th text-end">{t('amount')}</th>
                  <th className="th">{t('status')}</th>
                  <th className="th">{t('assignee')}</th>
                  {canUpdate && <th className="th">{t('actions')}</th>}
                </tr>
              </thead>
              <tbody>
                {rows.map((alert) => (
                  <tr key={alert.id} className="hover:bg-slate-50/60">
                    <td className="td font-medium text-slate-900">{alert.invoice.number}</td>
                    <td className="td text-slate-600">{alert.meter.code}</td>
                    <td className="td text-slate-600 text-xs">
                      {alert.rule ? (l === 'ar' && alert.rule.labelAr ? alert.rule.labelAr : alert.rule.labelFr) : '—'}
                    </td>
                    <td className="td text-slate-600 text-xs">
                      {l === 'ar' && alert.reasonAr ? alert.reasonAr : alert.reasonFr}
                    </td>
                    <td className="td text-end text-slate-600">{formatAmount(alert.amount, l)}</td>
                    <td className="td">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${statusColor(alert.status)}`}
                      >
                        {t(`status_${alert.status}`) ?? alert.status}
                      </span>
                    </td>
                    <td className="td text-slate-600 text-xs">
                      {alert.assigneeId ?? '—'}
                    </td>
                    {canUpdate && (
                      <td className="td">
                        <Link
                          href={`/${locale}/sanitation/${alert.id}`}
                          className="btn-ghost px-3 py-1.5 text-xs"
                        >
                          {t('view')}
                        </Link>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}

function statusColor(status: string) {
  switch (status) {
    case 'to_review': return 'bg-amber-50 text-amber-700'
    case 'disputed': return 'bg-rose-50 text-rose-700'
    case 'refunded': return 'bg-emerald-50 text-emerald-700'
    case 'rejected': return 'bg-slate-100 text-slate-500'
    default: return 'bg-slate-100 text-slate-500'
  }
}

function checkColor(status: string) {
  switch (status) {
    case 'compliant': return 'bg-emerald-50 text-emerald-700'
    case 'missing_charge':
    case 'unjustified_charge': return 'bg-rose-50 text-rose-700'
    default: return 'bg-amber-50 text-amber-700'
  }
}
