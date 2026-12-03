import { getTranslations } from 'next-intl/server'
import { apiFetch } from '@/lib/api'
import { getCurrentUser } from '@/lib/current-user'
import { formatDate } from '@mizan/shared'
import { Link } from '@/i18n/navigation'
import { CorrespondenceSendAction } from '../correspondences-status-action'

interface CorrespondenceDetail {
  id: string
  reference: string
  status: string
  subjectFr: string
  subjectAr: string | null
  bodyFr: string
  bodyAr: string | null
  recipientOrg: string
  recipientName: string | null
  meterId: string | null
  invoiceId: string | null
  sanitationAlertId: string | null
  reconciliationFindingId: string | null
  responseDueDate: string | null
  date: string
  createdAt: string
  updatedAt: string
  template: { id: string; code: string } | null
}

export default async function CorrespondenceDetailPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>
}) {
  const { locale, id } = await params
  const l = locale as 'fr' | 'ar'
  const t = await getTranslations('correspondence')
  const tCommon = await getTranslations('common')
  const user = await getCurrentUser()
  const canSend = user?.permissions.includes('correspondences.validate') ?? false

  const correspondence = await apiFetch<CorrespondenceDetail>(`/correspondences/${id}`).catch(() => null)
  if (!correspondence) {
    return <div className="card py-12 text-center">{tCommon('empty')}</div>
  }

  return (
    <div className="space-y-5">
      <nav className="flex gap-2">
        <Link href={`/${locale}/correspondences`} className="btn-ghost px-3 py-1.5 text-xs">
          {tCommon('back') ?? 'Retour'}
        </Link>
      </nav>

      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-900">{correspondence.reference}</h2>
          <p className="mt-1 text-sm text-slate-500">{correspondence.recipientOrg}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {canSend && correspondence.status === 'draft' && (
            <CorrespondenceSendAction locale={locale} id={correspondence.id} />
          )}
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="border-b border-slate-100 px-5 py-4">
          <h3 className="text-sm font-semibold text-slate-800">{t('subject')}</h3>
        </div>
        <div className="space-y-3 p-5">
          <p className="text-sm font-medium text-slate-800">{correspondence.subjectFr}</p>
          {correspondence.subjectAr && <p className="text-sm text-slate-500">{correspondence.subjectAr}</p>}
          <div className="rounded-lg bg-slate-50 p-3 text-sm text-slate-700">{correspondence.bodyFr}</div>
          {correspondence.bodyAr && <div className="rounded-lg bg-slate-50 p-3 text-sm text-slate-500">{correspondence.bodyAr}</div>}
          {correspondence.template && (
            <p className="text-xs text-slate-500">
              {t('template')}: {correspondence.template.code}
            </p>
          )}
          <div className="grid gap-2 text-sm sm:grid-cols-2">
            <div>
              <p className="text-xs text-slate-500 uppercase">{t('status')}</p>
              <p className="font-semibold">{correspondence.status}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500 uppercase">{t('date')}</p>
              <p className="font-semibold">{formatDate(correspondence.date, l)}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500 uppercase">{t('responseDue')}</p>
              <p className="font-semibold">{correspondence.responseDueDate ? formatDate(correspondence.responseDueDate, l) : '—'}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
