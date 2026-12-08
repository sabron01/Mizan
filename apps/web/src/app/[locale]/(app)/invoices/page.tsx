import { getTranslations } from 'next-intl/server'
import { apiFetch } from '@/lib/api'
import { getCurrentUser } from '@/lib/current-user'
import type { MeterRow, Paginated } from '@/lib/types'
import { formatAmount, formatDate, INVOICE_STATUS_LABELS, type Locale } from '@mizan/shared'
import { Link } from '@/i18n/navigation'
import { StatusBadge } from '@/components/status-badge'
import { InvoiceValidateButton } from './invoice-validate-button'

interface InvoiceRow {
  id: string
  number: string
  invoiceDate: string
  dueDate: string | null
  quantityM3: string
  totalAmount: string
  paidAmount: string
  status: string
  createdBy: { id: string; firstName: string; lastName: string }
  meter: { code: string; place: { nameFr: string; nameAr: string | null } }
}

interface PeriodOption {
  id: string
  code: string
  labelFr: string
  labelAr: string | null
}

export default async function InvoicesPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>
  searchParams: Promise<{ q?: string; status?: string; periodId?: string; meterId?: string }>
}) {
  const { locale } = await params
  const filters = await searchParams
  const l = locale as Locale
  const t = await getTranslations('invoices')
  const user = await getCurrentUser()
  const canCreate = user?.permissions.includes('invoices.create') ?? false
  const canValidate = user?.permissions.includes('invoices.validate') ?? false
  const canExport = user?.permissions.includes('invoices.export') ?? false

  const query = new URLSearchParams({ pageSize: '100' })
  if (filters.q?.trim()) query.set('q', filters.q.trim())
  if (filters.status) query.set('status', filters.status)
  if (filters.periodId) query.set('periodId', filters.periodId)
  if (filters.meterId) query.set('meterId', filters.meterId)

  const exportQuery = new URLSearchParams(query)
  exportQuery.delete('pageSize')
  exportQuery.set('locale', l)

  const [invoices, metersData, periodsData] = await Promise.all([
    apiFetch<Paginated<InvoiceRow>>(`/invoices?${query.toString()}`).catch(() => null),
    apiFetch<Paginated<MeterRow>>('/meters?pageSize=100').catch(() => null),
    apiFetch<Paginated<PeriodOption>>('/billing-periods?pageSize=100').catch(() => null),
  ])
  const rows = invoices?.data ?? []
  const meters = metersData?.data ?? []
  const periods = periodsData?.data ?? []
  const hasFilters = Boolean(filters.q?.trim() || filters.status || filters.periodId || filters.meterId)

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-900">{t('title')}</h2>
          <p className="mt-1 text-sm text-slate-500">{t('subtitle', { count: rows.length })}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {canCreate && (
            <Link href="/invoices/new" className="btn-primary">
              {t('newInvoice')}
            </Link>
          )}
          {canExport && (
            <a href={`/api/invoices/export?${exportQuery.toString()}`} className="btn-ghost" download>
              {t('export')}
            </a>
          )}
        </div>
      </div>

      <form method="get" className="card grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-5">
        <input
          type="search"
          name="q"
          defaultValue={filters.q ?? ''}
          placeholder={t('searchPlaceholder')}
          className="input"
        />
        <select name="status" defaultValue={filters.status ?? ''} className="input">
          <option value="">{t('filterStatus')}</option>
          {Object.entries(INVOICE_STATUS_LABELS).map(([code, labels]) => (
            <option key={code} value={code}>
              {labels[l]}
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
        <select name="meterId" defaultValue={filters.meterId ?? ''} className="input">
          <option value="">{t('filterMeter')}</option>
          {meters.map((meter) => (
            <option key={meter.id} value={meter.id}>
              {meter.code}
            </option>
          ))}
        </select>
        <div className="flex gap-2">
          <button type="submit" className="btn-primary flex-1">
            {t('filterApply')}
          </button>
          {hasFilters && (
            <Link href="/invoices" className="btn-ghost">
              {t('filterReset')}
            </Link>
          )}
        </div>
      </form>

      {!invoices ? (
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
                  <th className="th">{t('number')}</th>
                  <th className="th">{t('meter')}</th>
                  <th className="th">{t('invoiceDate')}</th>
                  <th className="th">{t('dueDate')}</th>
                  <th className="th text-end">{t('total')}</th>
                  <th className="th text-end">{t('paid')}</th>
                  <th className="th text-end">{t('outstanding')}</th>
                  <th className="th">{t('status')}</th>
                  {canValidate && <th className="th">{t('actions')}</th>}
                </tr>
              </thead>
              <tbody>
                {rows.map((invoice) => {
                  const outstanding = Number(invoice.totalAmount) - Number(invoice.paidAmount)
                  const canValidateThis =
                    canValidate &&
                    invoice.status === 'to_verify' &&
                    invoice.createdBy?.id !== user?.id
                  return (
                    <tr key={invoice.id} className="hover:bg-slate-50/60">
                      <td className="td font-medium text-slate-900">
                        <Link href={`/invoices/${invoice.id}`} className="hover:underline">
                          {invoice.number}
                        </Link>
                      </td>
                      <td className="td text-slate-600">
                        <span className="block">{invoice.meter.code}</span>
                        <span className="block text-xs text-slate-500">
                          {l === 'ar' && invoice.meter.place.nameAr
                            ? invoice.meter.place.nameAr
                            : invoice.meter.place.nameFr}
                        </span>
                      </td>
                      <td className="td text-slate-600">{formatDate(invoice.invoiceDate, l)}</td>
                      <td className="td text-slate-600">
                        {invoice.dueDate ? formatDate(invoice.dueDate, l) : '—'}
                      </td>
                      <td className="td text-end text-slate-600">
                        {formatAmount(Number(invoice.totalAmount), l)}
                      </td>
                      <td className="td text-end text-slate-600">
                        {formatAmount(Number(invoice.paidAmount), l)}
                      </td>
                      <td className="td text-end font-medium text-slate-600">
                        {formatAmount(outstanding, l)}
                      </td>
                      <td className="td">
                        <StatusBadge status={invoice.status} locale={l} />
                      </td>
                      {canValidate && (
                        <td className="td">
                          {canValidateThis ? (
                            <InvoiceValidateButton locale={locale} id={invoice.id} />
                          ) : (
                            '—'
                          )}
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
