import { getTranslations } from 'next-intl/server'
import { apiFetch } from '@/lib/api'
import { getCurrentUser } from '@/lib/current-user'
import type { MeterRow, Paginated } from '@/lib/types'
import { formatAmount } from '@mizan/shared'
import { Link } from '@/i18n/navigation'
import { ReconciliationFindingAction } from './reconciliation-status-action'
import { CreateSonedeRunForm } from './create-sonede-run-form'

interface ReconciliationRunRow {
  id: string
  meter: { id: string; code: string; sonedeNumber: string | null }
  startReading: { readingDate: string }
  endReading: { readingDate: string }
  actualConsumptionM3: number | string
  billedWaterAmount: number | string
  theoreticalWaterAmount: number | string | null
  differenceAmount: number | string | null
  status: string
  requiresManualReview: boolean
  _count: { invoices: number }
}

interface RealReadingOption {
  id: string
  readingDate: string
  currentIndex: string | null
  source: string
}

interface ReconciliationFindingRow {
  id: string
  meterId: string
  meter: { id: string; code: string; sonedeNumber: string | null }
  periodId: string | null
  readingId: string | null
  billedQuantity: number
  actualQuantity: number
  quantityGap: number
  unitPrice: number
  amountGap: number
  status: string
  resolutionType: string | null
  resolutionRef: string | null
  validatedById: string | null
  notes: string | null
  createdAt: string
}

export default async function ReconciliationPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>
  searchParams: Promise<{ status?: string; q?: string; meterId?: string }>
}) {
  const { locale } = await params
  const filters = await searchParams
  const l = locale as 'fr' | 'ar'
  const t = await getTranslations('reconciliation')
  const tCommon = await getTranslations('common')
  const user = await getCurrentUser()
  const canCreateRun = user?.permissions.includes('reconciliation.update') ?? false
  const canUpdate = user?.permissions.includes('reconciliation.update') ?? false
  const canValidate = user?.permissions.includes('reconciliation.validate') ?? false

  const status = filters.status ?? undefined
  const query = new URLSearchParams({ pageSize: '100' })
  if (status) query.set('status', status)
  if (filters.q?.trim()) query.set('q', filters.q.trim())

  const findings = await apiFetch<Paginated<ReconciliationFindingRow>>(
    `/reconciliation?${query}`,
  ).catch(() => null)
  const rows = findings?.data ?? []
  const [runs, metersData, readingsData] = await Promise.all([
    apiFetch<ReconciliationRunRow[]>('/reconciliation/runs').catch(() => null),
    canCreateRun ? apiFetch<Paginated<MeterRow>>('/meters?pageSize=100').catch(() => null) : Promise.resolve(null),
    canCreateRun && filters.meterId
      ? apiFetch<Paginated<RealReadingOption>>(`/readings?meterId=${encodeURIComponent(filters.meterId)}&pageSize=100`).catch(() => null)
      : Promise.resolve(null),
  ])
  const meters = metersData?.data ?? []
  const realReadings = (readingsData?.data ?? []).filter((reading) => reading.source !== 'estimated' && reading.currentIndex !== null)

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-900">{t('title')}</h2>
          <p className="mt-1 text-sm text-slate-500">{t('subtitle', { count: rows.length })}</p>
        </div>
      </div>



      {canCreateRun && (
        <section className="space-y-3">
          <div>
            <h3 className="text-base font-semibold text-slate-900">{t('createRunTitle')}</h3>
            <p className="mt-1 text-sm text-slate-500">{t('createRunSubtitle')}</p>
          </div>
          <form method="get" className="card flex flex-wrap items-end gap-3 p-4">
            <label className="label min-w-64 flex-1">
              {t('meter')}
              <select name="meterId" defaultValue={filters.meterId ?? ''} className="input mt-1">
                <option value="">{t('selectMeter')}</option>
                {meters.map((meter) => <option key={meter.id} value={meter.id}>{meter.code}</option>)}
              </select>
            </label>
            <button type="submit" className="btn-ghost">{t('loadReadings')}</button>
          </form>
          {filters.meterId && (
            meters.some((meter) => meter.id === filters.meterId) ? (
              <CreateSonedeRunForm locale={locale} meterId={filters.meterId} readings={realReadings} />
            ) : (
              <div className="card p-4 text-sm text-rose-600">{t('meterNotFound')}</div>
            )
          )}
        </section>
      )}
      <section className="space-y-3">
        <div>
          <h3 className="text-base font-semibold text-slate-900">{t('sonedeRunsTitle')}</h3>
          <p className="mt-1 text-sm text-slate-500">{t('sonedeRunsSubtitle')}</p>
        </div>
        {!runs ? (
          <div className="card py-8 text-center text-sm text-slate-500">{t('unavailable')}</div>
        ) : runs.length === 0 ? (
          <div className="card py-8 text-center text-sm text-slate-500">{t('noSonedeRuns')}</div>
        ) : (
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead><tr>
                  <th className="th">{t('meter')}</th>
                  <th className="th">{t('startReading')}</th>
                  <th className="th">{t('endReading')}</th>
                  <th className="th text-end">{t('actual')}</th>
                  <th className="th text-end">{t('billedWater')}</th>
                  <th className="th text-end">{t('theoreticalWater')}</th>
                  <th className="th text-end">{t('difference')}</th>
                  <th className="th">{t('status')}</th>
                </tr></thead>
                <tbody>{runs.map((run) => (
                  <tr key={run.id} className="hover:bg-slate-50/60">
                    <td className="td font-medium text-slate-900"><Link href={`/${locale}/reconciliation/runs/${run.id}`} className="text-blue-700 hover:underline">{run.meter.code}</Link></td>
                    <td className="td text-xs text-slate-600">{new Date(run.startReading.readingDate).toLocaleDateString(l)}</td>
                    <td className="td text-xs text-slate-600">{new Date(run.endReading.readingDate).toLocaleDateString(l)}</td>
                    <td className="td text-end">{Number(run.actualConsumptionM3).toFixed(3)}</td>
                    <td className="td text-end">{formatAmount(Number(run.billedWaterAmount), l)}</td>
                    <td className="td text-end">{run.theoreticalWaterAmount === null ? '—' : formatAmount(Number(run.theoreticalWaterAmount), l)}</td>
                    <td className="td text-end">{run.differenceAmount === null ? '—' : formatAmount(Number(run.differenceAmount), l)}</td>
                    <td className="td"><span className={run.requiresManualReview ? 'text-amber-700' : 'text-emerald-700'}>{run.requiresManualReview ? t('status_manual_review') : t('status_calculated')}</span></td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          </div>
        )}
      </section>
      {!findings ? (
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
                  <th className="th">{t('meter')}</th>
                  <th className="th">{t('period')}</th>
                  <th className="th text-end">{t('billed')}</th>
                  <th className="th text-end">{t('actual')}</th>
                  <th className="th text-end">{t('gap')}</th>
                  <th className="th text-end">{t('amountGap')}</th>
                  <th className="th">{t('status')}</th>
                  <th className="th">{t('actions')}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((finding) => (
                  <tr key={finding.id} className="hover:bg-slate-50/60">
                    <td className="td font-medium text-slate-900">{finding.meter.code}</td>
                    <td className="td text-slate-600 text-xs">{finding.periodId ?? '—'}</td>
                    <td className="td text-end text-slate-600">{Number(finding.billedQuantity).toFixed(3)}</td>
                    <td className="td text-end text-slate-600">{Number(finding.actualQuantity).toFixed(3)}</td>
                    <td className="td text-end text-slate-600 font-medium">
                      {finding.quantityGap >= 0 ? '+' : ''}{Number(finding.quantityGap).toFixed(3)}
                    </td>
                    <td className="td text-end text-slate-600">{formatAmount(finding.amountGap, l)}</td>
                    <td className="td">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${statusColor(finding.status)}`}
                      >
                        {t(`status_${finding.status}`) ?? finding.status}
                      </span>
                    </td>
                    <td className="td">
                      <div className="flex flex-wrap gap-2">
                        {(canValidate || canUpdate) && (
                          <ReconciliationFindingAction
                            locale={locale}
                            findingId={finding.id}
                            status={finding.status}
                            invoiceId={null}
                          />
                        )}
                        <Link
                          href={`/${locale}/reconciliation/${finding.id}`}
                          className="btn-ghost px-3 py-1.5 text-xs"
                        >
                          {t('view')}
                        </Link>
                      </div>
                    </td>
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
    case 'pending': return 'bg-amber-50 text-amber-700'
    case 'validated': return 'bg-blue-50 text-blue-700'
    case 'regularized': return 'bg-emerald-50 text-emerald-700'
    case 'claimed': return 'bg-rose-50 text-rose-700'
    case 'closed': return 'bg-slate-100 text-slate-500'
    default: return 'bg-slate-100 text-slate-500'
  }
}
