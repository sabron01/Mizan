import { getTranslations } from 'next-intl/server'
import { apiFetch } from '@/lib/api'
import { getCurrentUser } from '@/lib/current-user'
import type { Locale } from '@mizan/shared'
import { formatAmount, formatDate } from '@mizan/shared'
import { Link } from '@/i18n/navigation'

interface InvoiceDetail {
  id: string
  number: string
  meterId: string
  periodId: string | null
  invoiceDate: string
  dueDate: string | null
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
    quantity: number
    unitPrice: number
    amount: number
    position: number
  }>
  statusHistory: Array<{
    id: string
    oldStatus: string | null
    newStatus: string
    reason: string | null
    changedAt: string
    actor: { firstName: string; lastName: string } | null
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
  const canValidate = user?.permissions.includes('invoices.validate') ?? false

  const invoice = await apiFetch<InvoiceDetail>(`/invoices/${id}`).catch(() => null)
  if (!invoice) return <div className="card py-12 text-center">{tCommon('empty')}</div>

  const outstanding = Number(invoice.totalAmount) - Number(invoice.paidAmount)
  const canEdit = invoice.status === 'draft'

  return (
    <div className="space-y-5">
      <nav className="flex gap-2">
        <Link
          href={`/${locale}/invoices`}
          className="btn-ghost px-3 py-1.5 text-xs"
        >
          {tCommon('back')}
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
        <div className="flex flex-wrap gap-2">
          {canEdit && (
            <Link
              href={`/${locale}/invoices/${id}/edit`}
              className="btn-ghost"
            >
              {tCommon('edit')}
            </Link>
          )}
          {canValidate && invoice.status === 'to_verify' && (
            <button
              onClick={() => {
                if (
                  window.confirm(t('confirmValidate'))
                ) {
                  // Navigation handled by form action in a real implementation
                  alert(t('validateReason'))
                }
              }}
              className="btn-primary"
            >
              {t('validate')}
            </button>
          )}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card p-5">
          <h3 className="text-sm font-semibold text-slate-800 mb-3">
            {t('meter')}
          </h3>
          <p className="text-sm font-medium">{invoice.meter.code}</p>
          <p className="text-xs text-slate-500">
            {invoice.meter.sonedeNumber ?? '—'}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {l === 'ar' && invoice.meter.place.nameAr
              ? invoice.meter.place.nameAr
              : invoice.meter.place.nameFr}
          </p>
        </div>
        <div className="card p-5">
          <h3 className="text-sm font-semibold text-slate-800 mb-3">
            {t('invoiceDate')}
          </h3>
          <p className="text-sm font-medium">
            {formatDate(invoice.invoiceDate, l)}
          </p>
          <h3 className="text-sm font-semibold text-slate-800 mb-3 mt-4">
            {t('dueDate')}
          </h3>
          <p className="text-sm font-medium">
            {invoice.dueDate ? formatDate(invoice.dueDate, l) : '—'}
          </p>
        </div>
        <div className="card p-5">
          <h3 className="text-sm font-semibold text-slate-800 mb-3">
            {t('status')}
          </h3>
          <span
            className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${statusColor(invoice.status)}`}
          >
            {invoice.status.replace(/_/g, ' ')}
          </span>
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
          <p className="text-xs text-slate-500 uppercase">
            {t('outstanding')}
          </p>
          <p className="text-lg font-semibold text-rose-700">
            {formatAmount(outstanding, l)}
          </p>
        </div>
        <div className="card p-5">
          <p className="text-xs text-slate-500 uppercase">
            {t('quantity')}
          </p>
          <p className="text-lg font-semibold">
            {Number(invoice.quantityM3).toFixed(3)} m³
          </p>
        </div>
      </div>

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
              {invoice.lines.map((line, idx) => (
                <tr key={line.id} className="hover:bg-slate-50/60">
                  <td className="td text-slate-600 text-xs">{line.position + 1}</td>
                  <td className="td text-slate-600 text-xs capitalize">
                    {line.type}
                  </td>
                  <td className="td text-slate-800">{line.labelFr}</td>
                  <td className="td text-slate-600 text-xs">
                    {line.labelAr ?? '—'}
                  </td>
                  <td className="td text-end text-slate-600">
                    {Number(line.quantity).toFixed(3)}
                  </td>
                  <td className="td text-end text-slate-600">
                    {formatAmount(Number(line.unitPrice), l)}
                  </td>
                  <td className="td text-end text-slate-600 font-medium">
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
                    <td className="td text-slate-600 text-sm">
                      {formatDate(entry.changedAt, l)}
                    </td>
                    <td className="td text-slate-600 text-sm">
                      {entry.oldStatus ? entry.oldStatus.replace(/_/g, ' ') : '—'}
                    </td>
                    <td className="td text-slate-600 text-sm">
                      {entry.newStatus.replace(/_/g, ' ')}
                    </td>
                    <td className="td text-slate-600 text-sm">
                      {entry.reason ?? '—'}
                    </td>
                    <td className="td text-slate-600 text-sm">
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

function statusColor(status: string) {
  switch (status) {
    case 'paid': return 'bg-emerald-50 text-emerald-700'
    case 'validated': return 'bg-blue-50 text-blue-700'
    case 'to_verify': return 'bg-amber-50 text-amber-700'
    case 'disputed': return 'bg-rose-50 text-rose-700'
    case 'cancelled': return 'bg-slate-100 text-slate-500'
    case 'partially_paid': return 'bg-orange-50 text-orange-700'
    case 'credit_note': return 'bg-purple-50 text-purple-700'
    default: return 'bg-slate-100 text-slate-500'
  }
}
