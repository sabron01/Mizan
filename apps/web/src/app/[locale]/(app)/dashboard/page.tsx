import { getTranslations } from 'next-intl/server'
import { formatAmount, formatDate, type Locale } from '@mizan/shared'

import { Icon } from '@/components/icons'
import { KpiCard } from '@/components/kpi-card'
import { StatusBadge } from '@/components/status-badge'
import { Link } from '@/i18n/navigation'
import { apiFetch } from '@/lib/api'
import { getCurrentUser } from '@/lib/current-user'
import type { CategoryRow, InvoiceRow, Kpis, SeriesPoint } from '@/lib/types'

export default async function DashboardPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>
  searchParams: Promise<{ year?: string; categoryId?: string }>
}) {
  const { locale } = await params
  const filters = await searchParams
  const l = locale as Locale
  const t = await getTranslations('dashboard')
  const tCommon = await getTranslations('common')
  const user = await getCurrentUser()
  const canExport = user?.permissions.includes('reports.export') ?? false

  const currentYear = new Date().getFullYear()
  const selectedYear = filters.year && /^\d{4}$/.test(filters.year) ? Number(filters.year) : undefined
  const seriesYear = selectedYear ?? currentYear

  const categories = await apiFetch<CategoryRow[]>('/categories').catch(() => [])
  const categoryId = categories.some((c) => c.id === filters.categoryId)
    ? filters.categoryId
    : undefined

  const kpiQuery = new URLSearchParams()
  if (selectedYear) kpiQuery.set('year', String(selectedYear))
  if (categoryId) kpiQuery.set('categoryId', categoryId)

  const seriesQuery = new URLSearchParams({ year: String(seriesYear) })
  if (categoryId) seriesQuery.set('categoryId', categoryId)

  const exportQuery = new URLSearchParams({ year: String(seriesYear), locale: l })
  if (categoryId) exportQuery.set('categoryId', categoryId)

  const [kpis, pending, recent, series] = await Promise.all([
    apiFetch<Kpis>(`/dashboard/kpis${kpiQuery.size ? `?${kpiQuery}` : ''}`).catch(() => null),
    apiFetch<InvoiceRow[]>('/dashboard/pending-validations').catch(() => []),
    apiFetch<InvoiceRow[]>('/dashboard/recent-invoices').catch(() => []),
    apiFetch<SeriesPoint[]>(`/dashboard/series?${seriesQuery}`).catch(() => []),
  ])

  const maxTotal = Math.max(...series.map((point) => point.total), 1)
  const years = [currentYear, currentYear - 1, currentYear - 2, currentYear - 3]
  const hasFilters = Boolean(selectedYear || categoryId)

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-900">
            {t('greeting', { name: user?.firstName ?? '' })}
          </h2>
          <p className="mt-1 text-sm text-slate-500">{t('subtitle')}</p>
        </div>
        {canExport && (
          <a href={`/api/dashboard/export?${exportQuery.toString()}`} className="btn-ghost" download>
            {t('export')}
          </a>
        )}
      </div>

      <form method="get" className="card grid gap-3 p-4 sm:grid-cols-3">
        <select name="year" defaultValue={selectedYear ? String(selectedYear) : ''} className="input">
          <option value="">{t('allYears')}</option>
          {years.map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>
        <select name="categoryId" defaultValue={categoryId ?? ''} className="input">
          <option value="">{t('allCategories')}</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {l === 'ar' ? cat.labelAr : cat.labelFr}
            </option>
          ))}
        </select>
        <div className="flex gap-2">
          <button type="submit" className="btn-primary flex-1">
            {t('filterApply')}
          </button>
          {hasFilters && (
            <Link href="/dashboard" className="btn-ghost">
              {t('filterReset')}
            </Link>
          )}
        </div>
      </form>

      {!kpis ? (
        <div className="card px-6 py-12 text-center text-sm text-slate-500">
          {tCommon('empty')}
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <KpiCard
              label={t('meters')}
              value={String(kpis.meters.total)}
              hint={t('ofMeters', { total: kpis.meters.active })}
              icon="meter"
              tone="brand"
            />
            <KpiCard
              label={t('totalAmount')}
              value={formatAmount(kpis.invoices.totalAmount, l)}
              hint={`${t('outstanding')} : ${formatAmount(kpis.invoices.outstanding, l)}`}
              icon="invoice"
              tone="sky"
            />
            <KpiCard
              label={t('recovery')}
              value={`${kpis.invoices.recoveryRate.toLocaleString(l === 'fr' ? 'fr-TN' : 'ar-TN', { numberingSystem: 'latn' })} %`}
              hint={formatAmount(kpis.invoices.paidAmount, l)}
              icon="chart"
              tone="brand"
            />
            <KpiCard
              label={t('pending')}
              value={String(kpis.invoices.pendingValidation)}
              hint={formatAmount(kpis.invoices.outstanding, l)}
              icon="clock"
              tone={kpis.invoices.pendingValidation > 0 ? 'amber' : 'slate'}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <KpiCard
              label={t('sanitation')}
              value={String(kpis.sanitation.alerts)}
              hint={`${t('sanitationAmount')} : ${formatAmount(kpis.sanitation.amount, l)}`}
              icon="droplet"
              tone="rose"
            />
            <KpiCard
              label={t('savings')}
              value={formatAmount(kpis.sanitation.savings ?? 0, l)}
              icon="droplet"
              tone="brand"
            />
            <KpiCard
              label={t('reconciliation')}
              value={String(kpis.reconciliation.openFindings)}
              icon="scale"
              tone="amber"
            />
            {kpis.comparison ? (
              <KpiCard
                label={t('comparison')}
                value={`${kpis.comparison.deltaAmount >= 0 ? '+' : ''}${formatAmount(kpis.comparison.deltaAmount, l)}`}
                hint={`${t('vsPreviousYear', { year: kpis.comparison.previousYear })}${
                  kpis.comparison.deltaPercent !== null
                    ? ` (${kpis.comparison.deltaPercent >= 0 ? '+' : ''}${kpis.comparison.deltaPercent}%)`
                    : ''
                }`}
                icon="chart"
                tone="sky"
              />
            ) : (
              <KpiCard
                label={tCommon('quantity')}
                value={`${kpis.quantityM3.toLocaleString(l === 'fr' ? 'fr-TN' : 'ar-TN', { maximumFractionDigits: 0, numberingSystem: 'latn' })} m³`}
                icon="dashboard"
                tone="slate"
              />
            )}
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <div className="card p-5 lg:col-span-2">
              <div className="mb-5 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-800">{t('seriesTitle')}</h3>
                <span className="text-xs text-slate-400">{seriesYear}</span>
              </div>

              {series.length === 0 ? (
                <p className="py-10 text-center text-sm text-slate-400">{tCommon('empty')}</p>
              ) : (
                <div className="flex h-44 items-end gap-2">
                  {series.map((point) => (
                    <div key={point.month} className="group flex h-full flex-1 flex-col justify-end gap-2">
                      <div
                        className="w-full rounded-t-md bg-brand-500/80 transition-colors group-hover:bg-brand-600"
                        style={{ height: `${Math.max(3, (point.total / maxTotal) * 100)}%` }}
                        title={`${point.month} — ${formatAmount(point.total, l)}`}
                      />
                      <span className="text-center text-[10px] text-slate-400">
                        {point.month.slice(5)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="card flex flex-col p-5">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-800">{t('pendingTitle')}</h3>
                <Link
                  href="/invoices"
                  className="text-xs font-medium text-brand-700 hover:text-brand-800"
                >
                  {tCommon('viewAll')}
                </Link>
              </div>

              {pending.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-400">{t('pendingEmpty')}</p>
              ) : (
                <ul className="space-y-3">
                  {pending.map((invoice) => (
                    <li key={invoice.id} className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <Link
                          href={`/invoices/${invoice.id}`}
                          className="block truncate text-sm font-medium text-slate-800 hover:underline"
                        >
                          {invoice.number}
                        </Link>
                        <p className="truncate text-xs text-slate-500">
                          {l === 'ar' && invoice.meter.place.nameAr
                            ? invoice.meter.place.nameAr
                            : invoice.meter.place.nameFr}
                        </p>
                      </div>
                      <span className="shrink-0 text-sm font-medium text-slate-700">
                        {formatAmount(invoice.totalAmount, l)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div className="card overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <h3 className="text-sm font-semibold text-slate-800">{t('recentTitle')}</h3>
              <Link
                href="/invoices"
                className="inline-flex items-center gap-1 text-xs font-medium text-brand-700 hover:text-brand-800"
              >
                {tCommon('viewAll')}
                <Icon name="arrow" className="h-3.5 w-3.5 rtl:rotate-180" />
              </Link>
            </div>

            {recent.length === 0 ? (
              <p className="py-10 text-center text-sm text-slate-400">{t('recentEmpty')}</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr>
                      <th className="th">{tCommon('number')}</th>
                      <th className="th">{tCommon('name')}</th>
                      <th className="th">{tCommon('date')}</th>
                      <th className="th text-end">{tCommon('amount')}</th>
                      <th className="th">{tCommon('status')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recent.map((invoice) => (
                      <tr key={invoice.id} className="hover:bg-slate-50/60">
                        <td className="td font-medium text-slate-900">
                          <Link href={`/invoices/${invoice.id}`} className="hover:underline">
                            {invoice.number}
                          </Link>
                        </td>
                        <td className="td">
                          <span className="block text-slate-800">{invoice.meter.code}</span>
                          <span className="block text-xs text-slate-500">
                            {l === 'ar' && invoice.meter.place.nameAr
                              ? invoice.meter.place.nameAr
                              : invoice.meter.place.nameFr}
                          </span>
                        </td>
                        <td className="td whitespace-nowrap">{formatDate(invoice.invoiceDate, l)}</td>
                        <td className="td whitespace-nowrap text-end font-medium">
                          {formatAmount(invoice.totalAmount, l)}
                        </td>
                        <td className="td">
                          <StatusBadge status={invoice.status} locale={l} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}
