import { getTranslations } from 'next-intl/server'
import { apiFetch } from '@/lib/api'
import { getCurrentUser } from '@/lib/current-user'
import type { Paginated } from '@/lib/types'
import { formatAmount, formatDate } from '@mizan/shared'
import { Link } from '@/i18n/navigation'

interface InvoiceRow {
  id: string
  number: string
  invoiceDate: string
  dueDate: string | null
  quantityM3: string
  totalAmount: string
  paidAmount: string
  status: string
  meter: { code: string; place: { nameFr: string; nameAr: string | null } }
}

export default async function InvoicesPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  const l = locale as 'fr' | 'ar'
  const t = await getTranslations('invoices')
  const user = await getCurrentUser()
  const canCreate = user?.permissions.includes('invoices.create') ?? false

  const invoices = await apiFetch<Paginated<InvoiceRow>>(
    '/invoices?pageSize=100',
  ).catch(() => null)
  const rows = invoices?.data ?? []

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-900">{t('title')}</h2>
          <p className="mt-1 text-sm text-slate-500">{t('subtitle', { count: rows.length })}</p>
        </div>
        {canCreate && (
          <Link
            href={`/${locale}/invoices/new`}
            className="btn-primary"
          >
            {t('newInvoice')}
          </Link>
        )}
      </div>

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
                  <th className="th">{t('status')}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((invoice) => (
                  <tr key={invoice.id} className="hover:bg-slate-50/60">
                    <td className="td font-medium text-slate-900">{invoice.number}</td>
                    <td className="td text-slate-600">
                      <span className="block">{invoice.meter.code}</span>
                      <span className="block text-xs text-slate-500">
                        {l === 'ar' && invoice.meter.place.nameAr
                          ? invoice.meter.place.nameAr
                          : invoice.meter.place.nameFr}
                      </span>
                    </td>
                    <td className="td text-slate-600">{formatDate(invoice.invoiceDate, l)}</td>
                    <td className="td text-slate-600">{invoice.dueDate ? formatDate(invoice.dueDate, l) : '—'}</td>
                    <td className="td text-end text-slate-600">{formatAmount(Number(invoice.totalAmount), l)}</td>
                    <td className="td text-end text-slate-600">{formatAmount(Number(invoice.paidAmount), l)}</td>
                    <td className="td">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          invoice.status === 'paid'
                            ? 'bg-emerald-50 text-emerald-700'
                            : invoice.status === 'validated'
                              ? 'bg-blue-50 text-blue-700'
                              : invoice.status === 'to_verify'
                                ? 'bg-amber-50 text-amber-700'
                                : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {invoice.status.replace(/_/g, ' ')}
                      </span>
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
