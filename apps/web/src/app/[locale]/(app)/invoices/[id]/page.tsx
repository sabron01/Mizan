import { getTranslations } from 'next-intl/server'
import { apiFetch } from '@/lib/api'
import { getCurrentUser } from '@/lib/current-user'
import type { Locale } from '@mizan/shared'
import { formatAmount, formatDate } from '@mizan/shared'
import { Link } from '@/i18n/navigation'
import { StatusBadge } from '@/components/status-badge'
import { InvoiceLifecycleActions } from './invoice-lifecycle-actions'

interface InvoiceDetail {
  id: string
  number: string
  meterId: string
  periodId: string | null
  invoiceDate: string
  dueDate: string | null
  periodStart: string | null
  periodEnd: string | null
  readingMode: 'actual_index' | 'estimated_index' | 'no_new_index' | null
  billedConsumptionM3: number | null
  actualConsumptionM3: number | null
  isProvisional: boolean | null
  paymentDate: string | null
  validatedAt: string | null
  quantityM3: number
  waterAmount: number
  sanitationAmount: number
  fixedFees: number
  otherFees: number
  totalAmount: number
  paidAmount: number
  status: string
  sonedeInvoiceNumber: string | null
  notes: string | null
  createdAt: string
  updatedAt: string
  meter: {
    id: string
    code: string
    sonedeNumber: string | null
    place: { code: string; nameFr: string; nameAr: string | null }
  }
  period: { id: string; code: string; labelFr: string; labelAr: string } | null
  createdBy: { id: string; firstName: string; lastName: string }
  validatedBy: { id: string; firstName: string; lastName: string } | null
  lines: Array<{
    id: string
    type: string
    labelFr: string
    labelAr: string | null
    quantity: number | null
    unitPrice: number
    amount: number
    position: number
  }>
  payments: Array<{
    id: string
    amount: number
    paymentDate: string
    method: string
    reference: string | null
  }>
  statusHistory: Array<{
    id: string
    oldStatus: string | null
    newStatus: string
    reason: string | null
    createdAt: string
    actor: { id: string; firstName: string; lastName: string } | null
  }>
}

export default async function InvoiceDetailPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>
}) {
  const { locale, id } = await params
  const l = locale as Locale
  const t = await getTranslations('invoices')
  const tCommon = await getTranslations('common')
  const user = await getCurrentUser()
  const canUpdate = user?.permissions.includes('invoices.update') ?? false
  const canValidate = user?.permissions.includes('invoices.validate') ?? false
  const canDelete = user?.permissions.includes('invoices.delete') ?? false

  const invoice = await apiFetch<InvoiceDetail>(`/invoices/${id}`).catch(() => null)
  if (!invoice) return <div className="card py-12 text-center">{tCommon('empty')}</div>

  const outstanding = Math.max(0, Number(invoice.totalAmount) - Number(invoice.paidAmount))

  return (
    <div className="space-y-5">
      <nav className="flex items-center justify-between gap-2">
        <Link href="/invoices" className="btn-ghost px-3 py-1.5 text-xs">
          {tCommon('back')}
        </Link>
        <Link href={`/invoices/${id}/print`} className="btn-ghost px-3 py-1.5 text-xs">
          {t('printSheet')}
        </Link>
      </nav>

      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-900">
            {invoice.number}
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            {invoice.meter.code} —{' '}
            {l === 'ar' && invoice.meter.place.nameAr
              ? invoice.meter.place.nameAr
              : invoice.meter.place.nameFr}
          </p>
        </div>
        <StatusBadge status={invoice.status} locale={l} />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card p-5">
          <h3 className="mb-2 text-sm font-semibold text-slate-800">{t('meter')}</h3>
          <p className="text-sm font-medium">{invoice.meter.code}</p>
          <p className="text-xs text-slate-500">{invoice.meter.sonedeNumber ?? '—'}</p>
          <p className="mt-1 text-xs text-slate-500">
            {l === 'ar' && invoice.meter.place.nameAr
              ? invoice.meter.place.nameAr
              : invoice.meter.place.nameFr}
          </p>
          {invoice.period && (
            <p className="mt-3 text-xs text-slate-500">
              {t('period')}:{' '}
              {l === 'ar' && invoice.period.labelAr
                ? invoice.period.labelAr
                : invoice.period.labelFr}
            </p>
          )}
          {invoice.readingMode && (
            <p className="mt-2 text-xs text-slate-500">{t('readingMode')}: {t(
              invoice.readingMode === 'actual_index' ? 'actualIndexMode'
                : invoice.readingMode === 'estimated_index' ? 'estimatedIndexMode' : 'noNewIndexMode'
            )}</p>
          )}
          {invoice.periodStart && invoice.periodEnd && (
            <p className="mt-1 text-xs text-slate-500">
              {formatDate(invoice.periodStart, l)} – {formatDate(invoice.periodEnd, l)}
            </p>
          )}
          {invoice.isProvisional && (
            <p className="mt-1 text-xs font-medium text-amber-700">{t('provisional')}</p>
          )}
        </div>
        <div className="card p-5">
          <h3 className="mb-2 text-sm font-semibold text-slate-800">{t('invoiceDate')}</h3>
          <p className="text-sm font-medium">{formatDate(invoice.invoiceDate, l)}</p>
          <h3 className="mb-1 mt-3 text-sm font-semibold text-slate-800">{t('dueDate')}</h3>
          <p className="text-sm font-medium">
            {invoice.dueDate ? formatDate(invoice.dueDate, l) : '—'}
          </p>
          {invoice.sonedeInvoiceNumber && (
            <p className="mt-2 text-xs text-slate-500">
              {t('sonedeInvoiceNumber')}: {invoice.sonedeInvoiceNumber}
            </p>
          )}
        </div>
        <div className="card p-5 text-sm">
          <h3 className="mb-2 text-sm font-semibold text-slate-800">{t('status')}</h3>
          <p className="text-xs text-slate-500">
            {t('createdBy')}: {invoice.createdBy.firstName} {invoice.createdBy.lastName}
          </p>
          {invoice.validatedBy && (
            <p className="mt-1 text-xs text-slate-500">
              {t('validatedBy')}: {invoice.validatedBy.firstName} {invoice.validatedBy.lastName}
            </p>
          )}
          {invoice.validatedAt && (
            <p className="mt-1 text-xs text-slate-500">
              {t('validatedAt')}: {formatDate(invoice.validatedAt, l)}
            </p>
          )}
          {invoice.paymentDate && (
            <p className="mt-1 text-xs text-slate-500">
              {t('paymentDate')}: {formatDate(invoice.paymentDate, l)}
            </p>
          )}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-4">
        <div className="card p-5">
          <p className="text-xs text-slate-500 uppercase">{t('total')}</p>
          <p className="text-lg font-semibold">
            {formatAmount(Number(invoice.totalAmount), l)}
          </p>
        </div>
        <div className="card p-5">
          <p className="text-xs text-slate-500 uppercase">{t('paid')}</p>
          <p className="text-lg font-semibold">
            {formatAmount(Number(invoice.paidAmount), l)}
          </p>
        </div>
        <div className="card p-5">
          <p className="text-xs text-slate-500 uppercase">{t('outstanding')}</p>
          <p className="text-lg font-semibold text-rose-700">
            {formatAmount(outstanding, l)}
          </p>
        </div>
        <div className="card p-5">
          <p className="text-xs text-slate-500 uppercase">{invoice.readingMode ? t('billedQuantity') : t('quantity')}</p>
          <p className="text-lg font-semibold">
            {invoice.readingMode && invoice.billedConsumptionM3 == null
              ? '—'
              : Number(invoice.readingMode ? invoice.billedConsumptionM3 : invoice.quantityM3).toFixed(3) + ' m³'}
          </p>
          {invoice.actualConsumptionM3 != null && (
            <p className="mt-1 text-xs text-slate-500">
              {t('actualQuantity')}: {Number(invoice.actualConsumptionM3).toFixed(3)} m³
            </p>
          )}
        </div>
      </div>

      <InvoiceLifecycleActions
        locale={locale}
        id={id}
        status={invoice.status}
        outstanding={outstanding}
        isCreator={invoice.createdBy.id === user?.id}
        canUpdate={canUpdate}
        canValidate={canValidate}
        canDelete={canDelete}
      />

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr>
                <th className="th">{tCommon('position')}</th>
                <th className="th">{tCommon('type')}</th>
                <th className="th">{tCommon('labelFr')}</th>
                <th className="th">{tCommon('labelAr')}</th>
                <th className="th text-end">{tCommon('quantity')}</th>
                <th className="th text-end">{tCommon('unitPrice')}</th>
                <th className="th text-end">{tCommon('amount')}</th>
              </tr>
            </thead>
            <tbody>
              {invoice.lines.map((line) => (
                <tr key={line.id} className="hover:bg-slate-50/60">
                  <td className="td text-xs text-slate-600">{line.position + 1}</td>
                  <td className="td text-xs capitalize text-slate-600">{line.type}</td>
                  <td className="td text-slate-800">{line.labelFr}</td>
                  <td className="td text-xs text-slate-600">{line.labelAr ?? '—'}</td>
                  <td className="td text-end text-slate-600">
                    {line.quantity == null ? '—' : Number(line.quantity).toFixed(3)}
                  </td>
                  <td className="td text-end text-slate-600">
                    {formatAmount(Number(line.unitPrice), l)}
                  </td>
                  <td className="td text-end font-medium text-slate-600">
                    {formatAmount(Number(line.amount), l)}
                  </td>
                </tr>
              ))}
              <tr className="bg-slate-50 font-bold">
                <td colSpan={6} className="td text-end">
                  {tCommon('total')}
                </td>
                <td className="td text-end text-slate-900">
                  {formatAmount(Number(invoice.totalAmount), l)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {invoice.notes && (
        <div className="card p-5">
          <h3 className="mb-2 text-sm font-semibold text-slate-800">{t('notes')}</h3>
          <p className="text-sm text-slate-600">{invoice.notes}</p>
        </div>
      )}

      <div className="card overflow-hidden">
        <div className="border-b border-slate-100 px-5 py-4">
          <h3 className="text-sm font-semibold text-slate-800">{t('payments')}</h3>
        </div>
        {invoice.payments.length === 0 ? (
          <p className="px-5 py-6 text-sm text-slate-400">{t('noPayments')}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  <th className="th">{t('paymentDate')}</th>
                  <th className="th">{t('paymentMethod')}</th>
                  <th className="th">{t('paymentReference')}</th>
                  <th className="th text-end">{tCommon('amount')}</th>
                </tr>
              </thead>
              <tbody>
                {invoice.payments.map((payment) => (
                  <tr key={payment.id} className="hover:bg-slate-50/60">
                    <td className="td text-sm text-slate-600">
                      {formatDate(payment.paymentDate, l)}
                    </td>
                    <td className="td text-sm text-slate-600">{payment.method}</td>
                    <td className="td text-sm text-slate-600">{payment.reference ?? '—'}</td>
                    <td className="td text-end text-sm font-medium text-slate-800">
                      {formatAmount(Number(payment.amount), l)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {invoice.statusHistory.length > 0 && (
        <div className="card overflow-hidden">
          <div className="border-b border-slate-100 px-5 py-4">
            <h3 className="text-sm font-semibold text-slate-800">
              {t('statusHistory')}
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  <th className="th">{tCommon('date')}</th>
                  <th className="th">{tCommon('previousStatus')}</th>
                  <th className="th">{tCommon('status')}</th>
                  <th className="th">{tCommon('reason')}</th>
                  <th className="th">{tCommon('agent')}</th>
                </tr>
              </thead>
              <tbody>
                {invoice.statusHistory.map((entry) => (
                  <tr key={entry.id} className="hover:bg-slate-50/60">
                    <td className="td text-sm text-slate-600">
                      {formatDate(entry.createdAt, l)}
                    </td>
                    <td className="td text-sm text-slate-600">
                      {entry.oldStatus ? <StatusBadge status={entry.oldStatus} locale={l} /> : '—'}
                    </td>
                    <td className="td text-sm text-slate-600">
                      <StatusBadge status={entry.newStatus} locale={l} />
                    </td>
                    <td className="td text-sm text-slate-600">
                      {entry.reason ?? '—'}
                    </td>
                    <td className="td text-sm text-slate-600">
                      {entry.actor
                        ? `${entry.actor.firstName} ${entry.actor.lastName}`
                        : '—'}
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
