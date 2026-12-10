import { getTranslations } from 'next-intl/server'
import { notFound } from 'next/navigation'
import { apiFetch } from '@/lib/api'
import { getCurrentUser } from '@/lib/current-user'
import { formatDate } from '@mizan/shared'
import { Link } from '@/i18n/navigation'
import { SanitationStatusForm } from '../../sanitation-status-form'

interface StatusHistoryRow {
  id: string
  status: 'applicable' | 'exempt' | 'to_verify'
  effectiveFrom: string
  effectiveTo: string | null
  reason: string | null
  createdAt: string
  createdBy: { id: string; firstName: string; lastName: string } | null
}

interface MeterStatusResponse {
  meter: { id: string; code: string; sonedeNumber: string | null }
  currentStatus: string
  history: StatusHistoryRow[]
}

export default async function MeterSanitationStatusPage({
  params,
}: {
  params: Promise<{ locale: string; meterId: string }>
}) {
  const { locale, meterId } = await params
  const l = locale as 'fr' | 'ar'
  const t = await getTranslations('sanitation')
  const user = await getCurrentUser()
  const canUpdate = user?.permissions.includes('sanitation.update') ?? false
  const result = await apiFetch<MeterStatusResponse>(`/sanitation/meters/${meterId}/status-history`).catch(() => null)
  if (!result) notFound()

  return (
    <div className="space-y-5">
      <div>
        <Link href="/sanitation" className="text-sm text-slate-500 hover:text-slate-900">← {t('backToSanitation')}</Link>
        <h2 className="mt-2 text-xl font-semibold text-slate-900">{t('meterStatusHistory')}</h2>
        <p className="mt-1 text-sm text-slate-500">{result.meter.code}{result.meter.sonedeNumber ? ` · ${result.meter.sonedeNumber}` : ''}</p>
      </div>

      <div className="card p-5">
        <p className="text-xs uppercase text-slate-500">{t('currentMeterStatus')}</p>
        <p className="mt-1 text-lg font-semibold">{t(`meterStatus_${result.currentStatus}`)}</p>
      </div>

      {canUpdate && <SanitationStatusForm locale={locale} meterId={meterId} />}

      <section className="space-y-3">
        <h3 className="font-semibold text-slate-900">{t('history')}</h3>
        {result.history.length === 0 ? (
          <div className="card p-8 text-center text-sm text-slate-500">{t('noStatusHistory')}</div>
        ) : (
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead><tr>
                  <th className="th">{t('meterStatus')}</th>
                  <th className="th">{t('effectiveFrom')}</th>
                  <th className="th">{t('effectiveTo')}</th>
                  <th className="th">{t('reason')}</th>
                  <th className="th">{t('agent')}</th>
                  <th className="th">{t('createdAt')}</th>
                </tr></thead>
                <tbody>
                  {result.history.map((entry) => (
                    <tr key={entry.id}>
                      <td className="td">{t(`meterStatus_${entry.status}`)}</td>
                      <td className="td">{formatDate(entry.effectiveFrom, l)}</td>
                      <td className="td">{entry.effectiveTo ? formatDate(entry.effectiveTo, l) : '—'}</td>
                      <td className="td text-xs">{entry.reason ?? '—'}</td>
                      <td className="td text-xs">{entry.createdBy ? `${entry.createdBy.firstName} ${entry.createdBy.lastName}` : '—'}</td>
                      <td className="td text-xs">{formatDate(entry.createdAt, l)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>
    </div>
  )
}
