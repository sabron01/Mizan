import { notFound } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import { formatAmount, formatDate, INVOICE_STATUS_LABELS, type Locale } from '@mizan/shared'
import { apiFetch } from '@/lib/api'
import { PrintButton } from '@/app/[locale]/meters/[id]/print/print-button'

export const dynamic = 'force-dynamic'

interface InvoiceSheet {
  id: string
  number: string
  invoiceDate: string
  dueDate: string | null
  quantityM3: number
  totalAmount: number
  paidAmount: number
  status: string
  sonedeInvoiceNumber: string | null
  meter: {
    code: string
    sonedeNumber: string | null
    place: { code: string; nameFr: string; nameAr: string | null }
  }
  period: { code: string; labelFr: string; labelAr: string | null } | null
  createdBy: { firstName: string; lastName: string }
  validatedBy: { firstName: string; lastName: string } | null
  lines: Array<{
    id: string
    labelFr: string
    labelAr: string | null
    quantity: number
    unitPrice: number
    amount: number
    position: number
  }>
}

export default async function InvoicePrintSheet({
  params,
}: {
  params: Promise<{ locale: string; id: string }>
}) {
  const { locale, id } = await params
  const l = locale as Locale
  const t = await getTranslations('invoices')
  const tCommon = await getTranslations('common')
  const invoice = await apiFetch<InvoiceSheet>(`/invoices/${id}`).catch(() => null)
  if (!invoice) notFound()

  const statusLabels = INVOICE_STATUS_LABELS[invoice.status as keyof typeof INVOICE_STATUS_LABELS]
  const outstanding = Math.max(0, Number(invoice.totalAmount) - Number(invoice.paidAmount))

  return (
    <main className="mx-auto max-w-5xl space-y-6 bg-white p-6 text-slate-900 sm:p-10 print:max-w-none print:p-0">
      <div className="flex items-start justify-between border-b-2 border-slate-900 pb-5">
        <div>
          <p className="text-sm font-semibold">{tCommon('organization')}</p>
          <p className="mt-1 text-xs text-slate-500">{t('sheetSubtitle')}</p>
        </div>
        <PrintButton />
      </div>

      <div className="text-center">
        <h1 className="text-2xl font-bold">{t('sheetTitle')}</h1>
        <p className="mt-1 text-sm text-slate-500">
          {invoice.number} — {statusLabels ? statusLabels[l] : invoice.status}
        </p>
      </div>

      <section className="grid gap-5 md:grid-cols-2">
        <article className="rounded-xl border border-slate-200 p-5" dir="ltr">
          <h2 className="mb-3 border-b border-slate-200 pb-2 text-base font-semibold">Français</h2>
          <dl className="space-y-1.5 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500">Compteur</dt>
              <dd className="font-medium">{invoice.meter.code} ({invoice.meter.place.nameFr})</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500">Date facture</dt>
              <dd className="font-medium">{formatDate(invoice.invoiceDate, 'fr')}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500">Échéance</dt>
              <dd className="font-medium">{invoice.dueDate ? formatDate(invoice.dueDate, 'fr') : '—'}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500">Statut</dt>
              <dd className="font-medium">{statusLabels?.fr ?? invoice.status}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500">Total / Reste dû</dt>
              <dd className="font-semibold">
                {formatAmount(Number(invoice.totalAmount), 'fr')} / {formatAmount(outstanding, 'fr')}
              </dd>
            </div>
          </dl>
        </article>

        <article className="rounded-xl border border-slate-200 p-5" dir="rtl">
          <h2 className="mb-3 border-b border-slate-200 pb-2 text-base font-semibold">العربية</h2>
          <dl className="space-y-1.5 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500">العداد</dt>
              <dd className="font-medium">{invoice.meter.code} ({invoice.meter.place.nameAr ?? invoice.meter.place.nameFr})</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500">تاريخ الفاتورة</dt>
              <dd className="font-medium">{formatDate(invoice.invoiceDate, 'ar')}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500">تاريخ الاستحقاق</dt>
              <dd className="font-medium">{invoice.dueDate ? formatDate(invoice.dueDate, 'ar') : '—'}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500">الحالة</dt>
              <dd className="font-medium">{statusLabels?.ar ?? invoice.status}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500">المجموع / المتبقي</dt>
              <dd className="font-semibold">
                {formatAmount(Number(invoice.totalAmount), 'ar')} / {formatAmount(outstanding, 'ar')}
              </dd>
            </div>
          </dl>
        </article>
      </section>

      <section className="overflow-hidden rounded-xl border border-slate-200">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-slate-50">
              <th className="p-3 text-start">{tCommon('labelFr')}</th>
              <th className="p-3 text-start">{tCommon('labelAr')}</th>
              <th className="p-3 text-end">{tCommon('quantity')}</th>
              <th className="p-3 text-end">{tCommon('unitPrice')}</th>
              <th className="p-3 text-end">{tCommon('amount')}</th>
            </tr>
          </thead>
          <tbody>
            {invoice.lines.map((line) => (
              <tr key={line.id} className="border-t border-slate-100">
                <td className="p-3">{line.labelFr}</td>
                <td className="p-3">{line.labelAr ?? '—'}</td>
                <td className="p-3 text-end">{Number(line.quantity).toFixed(3)}</td>
                <td className="p-3 text-end">{formatAmount(Number(line.unitPrice), l)}</td>
                <td className="p-3 text-end font-medium">{formatAmount(Number(line.amount), l)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </main>
  )
}
