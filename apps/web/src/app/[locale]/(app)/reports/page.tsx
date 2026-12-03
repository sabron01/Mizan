import { getTranslations } from 'next-intl/server'
import { apiFetch } from '@/lib/api'
import { getCurrentUser } from '@/lib/current-user'
import { formatAmount } from '@mizan/shared'
import { ReportsGenerateButton } from './reports-generate-button'

interface ReportKpi {
  type: string
  period: { from: string | null; to: string | null }
  locale: string
  invoices: { count: number; totalAmount: number; paidAmount: number; outstanding: number }
  meters: { total: number }
  sanitation: { alerts: number; claimedAmount: number; obtainedAmount: number; refundedAmount: number }
  reconciliation: { findings: number }
  quantityM3: number
  sanitationAmount: number
}

export default async function ReportsPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  const l = locale as 'fr' | 'ar'
  const t = await getTranslations('reports')
  const tNav = await getTranslations('nav')
  const user = await getCurrentUser()
  const canExport = user?.permissions.includes('reports.export') ?? false

  const kpis = await apiFetch<ReportKpi>(`/reports/synthese?locale=${l}`).catch(() => null)

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-900">{t('title')}</h2>
          <p className="mt-1 text-sm text-slate-500">{t('subtitle')}</p>
        </div>
        {canExport && <ReportsGenerateButton locale={locale} />}
      </div>

      {!kpis ? (
        <div className="card py-12 text-center text-sm text-slate-500">{t('unavailable')}</div>
      ) : (
        <div className="space-y-5">
          <div className="card overflow-hidden">
            <div className="border-b border-slate-100 px-5 py-4">
              <h3 className="text-sm font-semibold text-slate-800">{t('kpis')}</h3>
            </div>
            <div className="space-y-4 p-5">
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <p className="text-xs text-slate-500 uppercase">{t('invoices')}</p>
                  <p className="text-lg font-semibold">{kpis.invoices.count}</p>
                  <p className="text-xs text-slate-500">{t('invoicesTotal')}: {formatAmount(kpis.invoices.totalAmount, l)}</p>
                  <p className="text-xs text-slate-500">{t('invoicesOutstanding')}: {formatAmount(kpis.invoices.outstanding, l)}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 uppercase">{t('quantity')}</p>
                  <p className="text-lg font-semibold">{kpis.quantityM3} m³</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 uppercase">{t('sanitationAmount')}</p>
                  <p className="text-lg font-semibold text-rose-700">{formatAmount(kpis.sanitationAmount, l)}</p>
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs text-slate-500 uppercase">{t('sanitationAlerts')}</p>
                  <p className="text-lg font-semibold">{kpis.sanitation.alerts}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 uppercase">{t('reconciliationFindings')}</p>
                  <p className="text-lg font-semibold">{kpis.reconciliation.findings}</p>
                </div>
              </div>
            </div>
          </div>
          <p className="text-xs text-slate-400">
            {tNav('dashboard')} · {kpis.period.from ?? '—'} → {kpis.period.to ?? '—'}
          </p>
        </div>
      )}
    </div>
  )
}
