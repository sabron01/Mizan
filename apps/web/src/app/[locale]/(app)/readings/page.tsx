import { getTranslations } from 'next-intl/server'
import { apiFetch } from '@/lib/api'
import { getCurrentUser } from '@/lib/current-user'
import type { MeterRow, Paginated } from '@/lib/types'
import { formatDate } from '@mizan/shared'
import { Link } from '@/i18n/navigation'

interface ReadingRow {
  id: string
  readingDate: string
  previousIndex: string | null
  currentIndex: string | null
  quantity: string | null
  source: string
  meter: { id: string; code: string; sonedeNumber: string | null; place: { code: string; nameFr: string; nameAr: string | null } }
  period: { id: string; code: string; labelFr: string; labelAr: string | null } | null
  agent: { id: string; firstName: string; lastName: string } | null
}

interface PeriodOption {
  id: string
  code: string
  labelFr: string
  labelAr: string | null
}

export default async function ReadingsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>
  searchParams: Promise<{ meterId?: string; periodId?: string; q?: string }>
}) {
  const { locale } = await params
  const filters = await searchParams
  const l = locale as 'fr' | 'ar'
  const t = await getTranslations('readings')
  const user = await getCurrentUser()
  const canCreate = user?.permissions.includes('readings.create') ?? false
  const canInvoice = user?.permissions.includes('invoices.create') ?? false

  const query = new URLSearchParams({ pageSize: '100' })
  if (filters.meterId) query.set('meterId', filters.meterId)
  if (filters.periodId) query.set('periodId', filters.periodId)
  if (filters.q?.trim()) query.set('q', filters.q.trim())

  const [readings, metersData, periodsData] = await Promise.all([
    apiFetch<Paginated<ReadingRow>>(`/readings?${query}`).catch(() => null),
    apiFetch<Paginated<MeterRow>>('/meters?pageSize=100').catch(() => null),
    apiFetch<Paginated<PeriodOption>>('/billing-periods?pageSize=100').catch(() => null),
  ])
  const rows = readings?.data ?? []
  const meters = metersData?.data ?? []
  const periods = periodsData?.data ?? []
  const hasFilters = Boolean(filters.q?.trim() || filters.meterId || filters.periodId)

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-900">{t('title')}</h2>
          <p className="mt-1 text-sm text-slate-500">{t('subtitle', { count: rows.length })}</p>
        </div>
        {canCreate && (
          <Link href="/readings/new" className="btn-primary">
            {t('newReading')}
          </Link>
        )}
      </div>

      <form method="get" className="card grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
        <input
          type="search"
          name="q"
          defaultValue={filters.q ?? ''}
          placeholder={t('searchPlaceholder')}
          className="input"
        />
        <select name="meterId" defaultValue={filters.meterId ?? ''} className="input">
          <option value="">{t('filterMeter')}</option>
          {meters.map((meter) => (
            <option key={meter.id} value={meter.id}>
              {meter.code}
            </option>
          ))}
        </select>
        <select name="periodId" defaultValue={filters.periodId ?? ''} className="input">
          <option value="">{t('filterPeriod')}</option>
          {periods.map((period) => (
            <option key={period.id} value={period.id}>
              {period.code} — {l === 'ar' && period.labelAr ? period.labelAr : period.labelFr}
            </option>
          ))}
        </select>
        <div className="flex gap-2">
          <button type="submit" className="btn-primary flex-1">
            {t('filterApply')}
          </button>
          {hasFilters && (
            <Link href="/readings" className="btn-ghost">
              {t('filterReset')}
            </Link>
          )}
        </div>
      </form>

      {!readings ? (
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
                  <th className="th">{t('place')}</th>
                  <th className="th">{t('readingDate')}</th>
                  <th className="th text-end">{t('previousIndex')}</th>
                  <th className="th text-end">{t('currentIndex')}</th>
                  <th className="th text-end">{t('quantity')}</th>
                  <th className="th">{t('source')}</th>
                  <th className="th">{t('agent')}</th>
                  {canInvoice && <th className="th" />}
                </tr>
              </thead>
              <tbody>
                {rows.map((reading) => {
                  const invoiceHref = `/invoices/new?meterId=${reading.meter.id}${reading.period ? `&periodId=${reading.period.id}` : ''}${reading.quantity ? `&quantity=${reading.quantity}` : ''}`
                  return (
                    <tr key={reading.id} className="hover:bg-slate-50/60">
                      <td className="td font-medium text-slate-900">{reading.meter.code}</td>
                      <td className="td text-slate-600">
                        {l === 'ar' && reading.meter.place.nameAr
                          ? reading.meter.place.nameAr
                          : reading.meter.place.nameFr}
                      </td>
                      <td className="td text-slate-600">{formatDate(reading.readingDate, l)}</td>
                      <td className="td text-end text-slate-600">{reading.previousIndex ?? '—'}</td>
                      <td className="td text-end text-slate-600">{reading.currentIndex ?? '—'}</td>
                      <td className="td text-end text-slate-600">{reading.quantity ?? '—'}</td>
                      <td className="td text-slate-600 text-xs">{reading.source}</td>
                      <td className="td text-slate-600 text-xs">
                        {reading.agent ? `${reading.agent.firstName} ${reading.agent.lastName}` : '—'}
                      </td>
                      {canInvoice && (
                        <td className="td text-end">
                          <Link href={invoiceHref} className="btn-ghost px-2.5 py-1 text-xs">
                            {t('createInvoice')}
                          </Link>
                        </td>
                      )}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
