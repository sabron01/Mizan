import { getTranslations } from 'next-intl/server'
import { apiFetch } from '@/lib/api'
import { getCurrentUser } from '@/lib/current-user'
import { formatAmount } from '@mizan/shared'
import { Link } from '@/i18n/navigation'
import { ReconciliationFindingAction } from '../reconciliation-status-action'

interface ReconciliationFindingDetail {
  id: string
  meterId: string
  periodId: string | null
  readingId: string | null
  billedQuantity: number
  actualQuantity: number
  quantityGap: number
  unitPrice: number
  amountGap: number
  status: string
  resolutionType: string | null
  resolutionRef: string | null
  validatedById: string | null
  validatedAt: string | null
  notes: string | null
  createdAt: string
  updatedAt: string
  meter: { id: string; code: string; sonedeNumber: string | null }
}

export default async function ReconciliationFindingDetailPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>
}) {
  const { locale, id } = await params
  const l = locale as 'fr' | 'ar'
  const t = await getTranslations('reconciliation')
  const tCommon = await getTranslations('common')
  const user = await getCurrentUser()
  const canValidate = user?.permissions.includes('reconciliation.validate') ?? false
  const canUpdate = user?.permissions.includes('reconciliation.update') ?? false

  const finding = await apiFetch<ReconciliationFindingDetail>(`/reconciliation/${id}`).catch(() => null)
  if (!finding) {
    return <div className="card py-12 text-center">{tCommon('empty')}</div>
  }

  const actionable = finding.status === 'pending' || finding.status === 'validated'

  return (
    <div className="space-y-5">
      <nav className="flex gap-2">
        <Link href={`/${locale}/reconciliation`} className="btn-ghost px-3 py-1.5 text-xs">
          {tCommon('back') ?? 'Retour'}
        </Link>
      </nav>

      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-900">
            {t('title')}
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            {t('meter')}: {finding.meter.code}
            {finding.meter.sonedeNumber ? ` — ${finding.meter.sonedeNumber}` : ''}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {(canValidate || canUpdate) && actionable && (
            <ReconciliationFindingAction
              locale={locale}
              findingId={finding.id}
              status={finding.status}
              invoiceId={null}
            />
          )}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card p-5">
          <h3 className="text-sm font-semibold text-slate-800 mb-3">{t('billed')}</h3>
          <p className="text-lg font-semibold">{Number(finding.billedQuantity).toFixed(3)} m³</p>
        </div>
        <div className="card p-5">
          <h3 className="text-sm font-semibold text-slate-800 mb-3">{t('actual')}</h3>
          <p className="text-lg font-semibold">{Number(finding.actualQuantity).toFixed(3)} m³</p>
        </div>
        <div className="card p-5">
          <h3 className="text-sm font-semibold text-slate-800 mb-3">{t('gap')}</h3>
          <p className="text-lg font-semibold">{Number(finding.quantityGap).toFixed(3)} m³</p>
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="border-b border-slate-100 px-5 py-4">
          <h3 className="text-sm font-semibold text-slate-800">{t('status')}</h3>
        </div>
        <div className="space-y-3 p-5">
          <span
            className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${statusColor(finding.status)}`}
          >
            {t(`status_${finding.status}`) ?? finding.status}
          </span>
          <div className="grid gap-2 text-sm sm:grid-cols-2">
            <div>
              <p className="text-xs text-slate-500 uppercase">{t('amountGap')}</p>
              <p className="font-semibold">{formatAmount(finding.amountGap, l)}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500 uppercase">{t('unitPrice')}</p>
              <p className="font-semibold">{formatAmount(finding.unitPrice, l)}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500 uppercase">{t('resolution')}</p>
              <p className="font-semibold">{finding.resolutionType ?? '—'}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500 uppercase">{t('period')}</p>
              <p className="font-semibold">{finding.periodId ?? '—'}</p>
            </div>
          </div>
          {finding.notes && (
            <div className="rounded-lg bg-slate-50 p-3 text-sm text-slate-600">{finding.notes}</div>
          )}
        </div>
      </div>
    </div>
  )
}

function statusColor(status: string) {
  switch (status) {
    case 'pending':
      return 'bg-amber-50 text-amber-700'
    case 'validated':
      return 'bg-blue-50 text-blue-700'
    case 'regularized':
      return 'bg-emerald-50 text-emerald-700'
    case 'claimed':
      return 'bg-rose-50 text-rose-700'
    case 'closed':
      return 'bg-slate-100 text-slate-500'
    default:
      return 'bg-slate-100 text-slate-500'
  }
}
