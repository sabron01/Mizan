import { getTranslations } from 'next-intl/server'
import { apiFetch } from '@/lib/api'
import { getCurrentUser } from '@/lib/current-user'
import { formatAmount } from '@mizan/shared'
import { Link } from '@/i18n/navigation'
import { SanitationAlertStatusAction } from '../sanitation-alert-status-action'

interface SanitationAlertDetail {
  id: string
  invoiceId: string
  meterId: string
  ruleId: string | null
  reasonFr: string
  reasonAr: string | null
  amount: number
  status: string
  assigneeId: string | null
  claimedAmount: number | null
  obtainedAmount: number | null
  refundedAmount: number | null
  notes: string | null
  createdAt: string
  updatedAt: string
  invoice: { id: string; number: string; status: string }
  meter: { id: string; code: string; sonedeNumber: string | null }
  rule: { id: string; code: string; labelFr: string; labelAr: string } | null
}

export default async function SanitationAlertDetailPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>
}) {
  const { locale, id } = await params
  const l = locale as 'fr' | 'ar'
  const t = await getTranslations('sanitation')
  const tCommon = await getTranslations('common')
  const user = await getCurrentUser()
  const canUpdate = user?.permissions.includes('sanitation.update') ?? false

  const alert = await apiFetch<SanitationAlertDetail>(`/sanitation/${id}`).catch(() => null)
  if (!alert) {
    return <div className="card py-12 text-center">{tCommon('empty')}</div>
  }

  return (
    <div className="space-y-5">
      <nav className="flex gap-2">
        <Link href={`/${locale}/sanitation`} className="btn-ghost px-3 py-1.5 text-xs">
          {tCommon('back') ?? 'Retour'}
        </Link>
      </nav>

      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-900">
            {alert.invoice.number}
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            {t('meter')}: {alert.meter.code}
            {alert.meter.sonedeNumber ? ` — ${alert.meter.sonedeNumber}` : ''}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {canUpdate && (
            <SanitationAlertStatusAction locale={locale} alertId={alert.id} status={alert.status} />
          )}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card p-5">
          <h3 className="text-sm font-semibold text-slate-800 mb-3">{t('status')}</h3>
          <span
            className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${statusColor(alert.status)}`}
          >
            {t(`status_${alert.status}`) ?? alert.status}
          </span>
        </div>
        <div className="card p-5">
          <h3 className="text-sm font-semibold text-slate-800 mb-3">{t('amount')}</h3>
          <p className="text-lg font-semibold">{formatAmount(alert.amount, l)}</p>
        </div>
        <div className="card p-5">
          <h3 className="text-sm font-semibold text-slate-800 mb-3">{t('rule')}</h3>
          <p className="text-sm font-medium">
            {alert.rule ? (l === 'ar' && alert.rule.labelAr ? alert.rule.labelAr : alert.rule.labelFr) : '—'}
          </p>
        </div>
      </div>

      <div className="card p-5">
        <h3 className="text-sm font-semibold text-slate-800 mb-3">{t('reason')}</h3>
        <p className="text-sm text-slate-700">{l === 'ar' && alert.reasonAr ? alert.reasonAr : alert.reasonFr}</p>
        {alert.reasonAr && alert.reasonFr !== alert.reasonAr && (
          <p className="mt-2 text-sm text-slate-500">{alert.reasonAr}</p>
        )}
        {alert.notes && (
          <div className="mt-4 rounded-lg bg-slate-50 p-3 text-sm text-slate-600">{alert.notes}</div>
        )}
      </div>

      <div className="card overflow-hidden">
        <div className="border-b border-slate-100 px-5 py-4">
          <h3 className="text-sm font-semibold text-slate-800">{t('totals')}</h3>
        </div>
        <div className="grid gap-4 p-5 sm:grid-cols-3">
          <div>
            <p className="text-xs text-slate-500 uppercase">{t('claimed')}</p>
            <p className="text-sm font-semibold text-rose-700">
              {formatAmount(alert.claimedAmount ?? 0, l)}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 uppercase">{t('obtained')}</p>
            <p className="text-sm font-semibold text-emerald-700">
              {formatAmount(alert.obtainedAmount ?? 0, l)}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 uppercase">{t('refunded')}</p>
            <p className="text-sm font-semibold text-blue-700">
              {formatAmount(alert.refundedAmount ?? 0, l)}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

function statusColor(status: string) {
  switch (status) {
    case 'to_review':
      return 'bg-amber-50 text-amber-700'
    case 'disputed':
      return 'bg-rose-50 text-rose-700'
    case 'refunded':
      return 'bg-emerald-50 text-emerald-700'
    case 'rejected':
      return 'bg-slate-100 text-slate-500'
    default:
      return 'bg-slate-100 text-slate-500'
  }
}
