import { getTranslations } from 'next-intl/server'
import { apiFetch } from '@/lib/api'
import { getCurrentUser } from '@/lib/current-user'
import type { MeterRow, Paginated } from '@/lib/types'
import { ScheduleForm } from './schedule-form'

type Schedule = {
  id: string; startMonth: number; cycleMonths: number; effectiveFrom: string
  effectiveTo: string | null; reason: string | null; createdAt: string
}
type CyclePreview = { start: string; endExclusive: string; displayedEnd: string }
type BillingAlert = {
  id: string; expectedPeriodStart: string; expectedPeriodEnd: string; alertDate: string; status: string
}
type MeterSchedules = { meter: { id: string; code: string; sonedeNumber: string | null }; data: Schedule[] }

const monthName = (month: number, locale: string) =>
  new Intl.DateTimeFormat(locale === 'ar' ? 'ar-TN' : 'fr-FR', { month: 'long', timeZone: 'UTC' })
    .format(new Date(Date.UTC(2026, month - 1, 1)))

export default async function MeterBillingSchedulesPage({
  params, searchParams,
}: {
  params: Promise<{ locale: string }>
  searchParams: Promise<{ meterId?: string }>
}) {
  const { locale } = await params
  const filters = await searchParams
  const t = await getTranslations('meterSchedules')
  const me = await getCurrentUser()
  const canManage = me?.permissions.includes('periods.manage') ?? false
  const meters = await apiFetch<Paginated<MeterRow>>('/meters?pageSize=100').catch(() => null)
  const selected = meters?.data.find((meter) => meter.id === filters.meterId) ?? meters?.data[0]
  let result: MeterSchedules | null = null
  let alerts: BillingAlert[] = []
  let preview: CyclePreview[] = []
  if (selected) {
    const responses = await Promise.all([
      apiFetch<MeterSchedules>(`/meters/${selected.id}/billing-schedules`).catch(() => null),
      apiFetch<BillingAlert[]>(`/sonede/billing-alerts?meterId=${selected.id}`).catch(() => []),
    ])
    result = responses[0]
    alerts = responses[1]
    const latest = result?.data[0]
    if (latest) {
      const query = new URLSearchParams({
        startMonth: String(latest.startMonth),
        cycleMonths: String(latest.cycleMonths),
        from: latest.effectiveFrom,
        count: '6',
      })
      preview = await apiFetch<CyclePreview[]>(`/meters/${selected.id}/billing-schedules/preview?${query}`).catch(() => [])
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-semibold tracking-tight text-slate-900">{t('title')}</h2>
        <p className="mt-1 text-sm text-slate-500">{t('subtitle')}</p>
      </div>
      <form method="get" className="card flex flex-wrap items-end gap-3 p-4">
        <label className="label min-w-64 flex-1">
          {t('meter')}
          <select name="meterId" defaultValue={selected?.id ?? ''} className="input mt-1">
            {(meters?.data ?? []).map((meter) => <option key={meter.id} value={meter.id}>{meter.code} — {meter.sonedeNumber || '—'}</option>)}
          </select>
        </label>
        <button className="btn-primary" type="submit">{t('show')}</button>
      </form>
      {!selected ? (
        <div className="card py-12 text-center text-sm text-slate-500">{t('noMeters')}</div>
      ) : !result ? (
        <div className="card py-12 text-center text-sm text-slate-500">{t('unavailable')}</div>
      ) : (
        <>
          <div className="card p-4">
            <p className="text-sm text-slate-500">{t('selectedMeter')}</p>
            <p className="mt-1 font-semibold text-slate-900">{result.meter.code} <span className="font-normal text-slate-500">{result.meter.sonedeNumber ?? ''}</span></p>
          </div>
          {canManage && <ScheduleForm locale={locale} meterId={selected.id} />}
          <section className="card overflow-hidden">
            <div className="border-b border-slate-100 px-4 py-3 font-semibold">{t('history')}</div>
            {result.data.length === 0 ? (
              <p className="p-6 text-sm text-slate-500">{t('empty')}</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead><tr><th className="th">{t('startMonth')}</th><th className="th">{t('cycle')}</th><th className="th">{t('effectiveFrom')}</th><th className="th">{t('effectiveTo')}</th><th className="th">{t('reason')}</th></tr></thead>
                  <tbody>{result.data.map((schedule) => (
                    <tr key={schedule.id}>
                      <td className="td capitalize">{monthName(schedule.startMonth, locale)}</td>
                      <td className="td">{schedule.cycleMonths} {t('months')}</td>
                      <td className="td">{new Date(schedule.effectiveFrom).toLocaleDateString(locale === 'ar' ? 'ar-TN' : 'fr-FR')}</td>
                      <td className="td">{schedule.effectiveTo ? new Date(new Date(schedule.effectiveTo).getTime() - 86400000).toLocaleDateString(locale === 'ar' ? 'ar-TN' : 'fr-FR') : (new Date(schedule.effectiveFrom) > new Date() ? t('scheduled') : t('current'))}</td>
                      <td className="td">{schedule.reason || '—'}</td>
                    </tr>
                  ))}</tbody>
                </table>
              </div>
            )}
          </section>
          {preview.length > 0 && <section className="card overflow-hidden">
            <div className="border-b border-slate-100 px-4 py-3 font-semibold">{t('preview')}</div>
            <div className="overflow-x-auto"><table className="w-full text-sm">
              <thead><tr><th className="th">{t('periodStart')}</th><th className="th">{t('periodEnd')}</th></tr></thead>
              <tbody>{preview.map((cycle) => <tr key={cycle.start}>
                <td className="td">{new Date(cycle.start).toLocaleDateString(locale)}</td>
                <td className="td">{new Date(cycle.displayedEnd).toLocaleDateString(locale)}</td>
              </tr>)}</tbody>
            </table></div>
          </section>}
          <section className="card overflow-hidden">
            <div className="border-b border-slate-100 px-4 py-3 font-semibold">{t('alerts')}</div>
            {alerts.length === 0 ? <p className="p-5 text-sm text-slate-500">{t('noAlerts')}</p> : (
              <div className="overflow-x-auto"><table className="w-full text-sm">
                <thead><tr><th className="th">{t('periodStart')}</th><th className="th">{t('periodEnd')}</th><th className="th">{t('alertDate')}</th><th className="th">{t('alertStatus')}</th></tr></thead>
                <tbody>{alerts.map((alert) => <tr key={alert.id}>
                  <td className="td">{new Date(alert.expectedPeriodStart).toLocaleDateString(locale)}</td>
                  <td className="td">{new Date(new Date(alert.expectedPeriodEnd).getTime() - 86400000).toLocaleDateString(locale)}</td>
                  <td className="td">{new Date(alert.alertDate).toLocaleDateString(locale)}</td>
                  <td className="td">{alert.status}</td>
                </tr>)}</tbody>
              </table></div>
            )}
          </section>
        </>
      )}
    </div>
  )
}
