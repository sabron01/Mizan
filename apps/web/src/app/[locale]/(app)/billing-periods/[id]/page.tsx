import { getTranslations } from 'next-intl/server'
import { apiFetch } from '@/lib/api'
import { getCurrentUser } from '@/lib/current-user'
import { formatDate } from '@mizan/shared'
import { Link } from '@/i18n/navigation'
import { PeriodStatusAction } from '../period-status-action'

interface PeriodDetail {
  id: string
  code: string
  labelFr: string
  labelAr: string | null
  startDate: string
  endDate: string
  status: 'open' | 'closed'
  exerciseId: string
  exercise: { id: string; year: number; label: string; status: string }
}

export default async function BillingPeriodPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>
}) {
  const { locale, id } = await params
  const l = locale as 'fr' | 'ar'
  const t = await getTranslations('billing-periods')
  const tCommon = await getTranslations('common')
  const user = await getCurrentUser()
  const canManage = user?.permissions.includes('periods.manage') ?? false

  const period = await apiFetch<PeriodDetail>(`/billing-periods/${id}`).catch(() => null)
  if (!period) {
    return <div className="card py-12 text-center text-sm text-slate-500">{tCommon('empty')}</div>
  }

  return (
    <div className="space-y-5">
      <nav>
        <Link href="/billing-periods" className="btn-ghost px-3 py-1.5 text-xs">
          {tCommon('back')}
        </Link>
      </nav>

      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-900">{period.code}</h2>
          <p className="mt-1 text-sm text-slate-500">
            {l === 'ar' && period.labelAr ? period.labelAr : period.labelFr}
          </p>
        </div>
        {canManage && (
          <div className="flex flex-wrap gap-2">
            {period.status === 'open' && period.exercise.status === 'open' && (
              <Link href={`/${locale}/billing-periods/${period.id}/edit`} className="btn-ghost">
                {t('edit')}
              </Link>
            )}
            <PeriodStatusAction locale={locale} id={period.id} status={period.status} />
          </div>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card p-5">
          <p className="text-xs uppercase text-slate-500">{t('exercise')}</p>
          <p className="text-lg font-semibold">{period.exercise.year}</p>
          <p className="text-xs text-slate-500">{period.exercise.label}</p>
        </div>
        <div className="card p-5">
          <p className="text-xs uppercase text-slate-500">{t('startDate')}</p>
          <p className="text-lg font-semibold">{formatDate(period.startDate, l)}</p>
        </div>
        <div className="card p-5">
          <p className="text-xs uppercase text-slate-500">{t('endDate')}</p>
          <p className="text-lg font-semibold">{formatDate(period.endDate, l)}</p>
        </div>
        <div className="card p-5">
          <p className="text-xs uppercase text-slate-500">{t('status')}</p>
          <span
            className={`mt-1 inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
              period.status === 'open'
                ? 'bg-emerald-50 text-emerald-700'
                : 'bg-slate-100 text-slate-500'
            }`}
          >
            {period.status === 'open' ? t('status_open') : t('status_closed')}
          </span>
        </div>
      </div>
    </div>
  )
}
