import { getTranslations } from 'next-intl/server'
import { apiFetch } from '@/lib/api'
import { getCurrentUser } from '@/lib/current-user'
import type { Paginated } from '@/lib/types'
import { formatDate } from '@mizan/shared'
import { Link } from '@/i18n/navigation'

interface BillingPeriodRow {
  id: string
  code: string
  labelFr: string
  labelAr: string | null
  startDate: string
  endDate: string
  status: string
  exercise: { id: string; year: number; status: string }
}

export default async function BillingPeriodsPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  const l = locale as 'fr' | 'ar'
  const t = await getTranslations('billing-periods')
  const user = await getCurrentUser()
  const canManage = user?.permissions.includes('periods.manage') ?? false

  const periods = await apiFetch<Paginated<BillingPeriodRow>>(
    '/billing-periods?pageSize=100',
  ).catch(() => null)
  const rows = periods?.data ?? []

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-900">{t('title')}</h2>
          <p className="mt-1 text-sm text-slate-500">{t('subtitle', { count: rows.length })}</p>
        </div>
        {canManage && (
          <Link
            href={`/${locale}/billing-periods/new`}
            className="btn-primary"
          >
            {t('newPeriod')}
          </Link>
        )}
      </div>

      {!periods ? (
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
                  <th className="th">{t('code')}</th>
                  <th className="th">{t('label')}</th>
                  <th className="th">{t('exercise')}</th>
                  <th className="th">{t('startDate')}</th>
                  <th className="th">{t('endDate')}</th>
                  <th className="th">{t('status')}</th>
                  {canManage && <th className="th">{t('actions')}</th>}
                </tr>
              </thead>
              <tbody>
                {rows.map((period) => (
                  <tr key={period.id} className="hover:bg-slate-50/60">
                    <td className="td font-medium text-slate-900">{period.code}</td>
                    <td className="td text-slate-600">
                      {l === 'ar' && period.labelAr ? period.labelAr : period.labelFr}
                    </td>
                    <td className="td text-slate-600">{`Exercice ${period.exercise.year}`}</td>
                    <td className="td text-slate-600">{formatDate(period.startDate, l)}</td>
                    <td className="td text-slate-600">{formatDate(period.endDate, l)}</td>
                    <td className="td">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          period.status === 'open'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {period.status === 'open' ? t('status_open') : t('status_closed')}
                      </span>
                    </td>
                    {canManage && (
                      <td className="td">
                        <Link
                          href={`/${locale}/billing-periods/${period.id}`}
                          className="btn-ghost px-3 py-1.5 text-xs"
                        >
                          {t('view')}
                        </Link>
                      </td>
                    )}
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
