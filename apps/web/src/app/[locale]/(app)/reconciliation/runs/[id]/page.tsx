import { getTranslations } from 'next-intl/server'
import { apiFetch } from '@/lib/api'
import { formatAmount } from '@mizan/shared'
import { Link } from '@/i18n/navigation'

interface RunDetail {
  id: string
  status: string
  requiresManualReview: boolean
  startIndex: number | string
  endIndex: number | string
  actualConsumptionM3: number | string
  billedWaterAmount: number | string
  theoreticalWaterAmount: number | string | null
  differenceAmount: number | string | null
  meter: { code: string; sonedeNumber: string | null }
  startReading: { readingDate: string }
  endReading: { readingDate: string }
  invoices: Array<{
    id: string
    billedConsumptionM3: number | string | null
    allocatedActualConsumptionM3: number | string | null
    billedWaterAmount: number | string
    theoreticalWaterAmount: number | string | null
    requiresManualReview: boolean
    invoice: { number: string; periodStart: string | null; periodEnd: string | null }
    tariffSnapshot: { pricePerM3: number | string; quantityM3: number | string } | null
  }>
}

export default async function SonedeRunDetailPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>
}) {
  const { locale, id } = await params
  const l = locale as 'fr' | 'ar'
  const t = await getTranslations('reconciliation')
  const tCommon = await getTranslations('common')
  const run = await apiFetch<RunDetail>(`/reconciliation/runs/${id}`).catch(() => null)

  if (!run) return <div className="card py-12 text-center">{tCommon('empty')}</div>

  return (
    <div className="space-y-5">
      <nav>
        <Link href={`/${locale}/reconciliation`} className="btn-ghost px-3 py-1.5 text-xs">
          {tCommon('back')}
        </Link>
      </nav>
      <header>
        <h2 className="text-xl font-semibold tracking-tight text-slate-900">{t('sonedeRunDetailTitle')}</h2>
        <p className="mt-1 text-sm text-slate-500">{t('meter')}: {run.meter.code}{run.meter.sonedeNumber ? ` — ${run.meter.sonedeNumber}` : ''}</p>
      </header>

      {run.requiresManualReview && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          {t('manualReviewNotice')}
        </div>
      )}

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Metric label={t('actual')} value={`${Number(run.actualConsumptionM3).toFixed(3)} m³`} />
        <Metric label={t('billedWater')} value={formatAmount(Number(run.billedWaterAmount), l)} />
        <Metric label={t('theoreticalWater')} value={run.theoreticalWaterAmount === null ? '—' : formatAmount(Number(run.theoreticalWaterAmount), l)} />
        <Metric label={t('difference')} value={run.differenceAmount === null ? '—' : formatAmount(Number(run.differenceAmount), l)} />
      </section>

      <section className="card p-5">
        <h3 className="mb-3 text-sm font-semibold text-slate-800">{t('readingInterval')}</h3>
        <div className="grid gap-3 text-sm sm:grid-cols-2">
          <div><p className="text-xs text-slate-500">{t('startReading')}</p><p className="font-medium">{new Date(run.startReading.readingDate).toLocaleDateString(l)} · {Number(run.startIndex).toFixed(3)}</p></div>
          <div><p className="text-xs text-slate-500">{t('endReading')}</p><p className="font-medium">{new Date(run.endReading.readingDate).toLocaleDateString(l)} · {Number(run.endIndex).toFixed(3)}</p></div>
        </div>
      </section>

      <section className="card overflow-hidden">
        <div className="border-b border-slate-100 px-5 py-4"><h3 className="text-sm font-semibold text-slate-800">{t('includedInvoices')}</h3></div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead><tr>
              <th className="th">{t('invoice')}</th>
              <th className="th text-end">{t('billed')}</th>
              <th className="th text-end">{t('allocatedActual')}</th>
              <th className="th text-end">{t('billedWater')}</th>
              <th className="th text-end">{t('theoreticalWater')}</th>
              <th className="th">{t('status')}</th>
            </tr></thead>
            <tbody>{run.invoices.map((item) => (
              <tr key={item.id}>
                <td className="td font-medium">{item.invoice.number}</td>
                <td className="td text-end">{item.billedConsumptionM3 === null ? '—' : Number(item.billedConsumptionM3).toFixed(3)}</td>
                <td className="td text-end">{item.allocatedActualConsumptionM3 === null ? '—' : Number(item.allocatedActualConsumptionM3).toFixed(3)}</td>
                <td className="td text-end">{formatAmount(Number(item.billedWaterAmount), l)}</td>
                <td className="td text-end">{item.theoreticalWaterAmount === null ? '—' : formatAmount(Number(item.theoreticalWaterAmount), l)}</td>
                <td className="td">{item.requiresManualReview ? t('status_manual_review') : t('status_calculated')}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      </section>
    </div>
  )
}

function Metric({ label, value }: { label: string; value: string }) {
  return <div className="card p-5"><p className="text-xs text-slate-500">{label}</p><p className="mt-2 text-lg font-semibold text-slate-900">{value}</p></div>
}
