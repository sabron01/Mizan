import { getTranslations } from 'next-intl/server'
import { apiFetch } from '@/lib/api'
import { getCurrentUser } from '@/lib/current-user'
import type { Paginated } from '@/lib/types'
import { formatDate } from '@mizan/shared'
import { Link } from '@/i18n/navigation'
import { CorrespondenceSendAction } from './correspondences-status-action'

interface CorrespondenceRow {
  id: string
  reference: string
  status: string
  subjectFr: string
  recipientOrg: string
  date: string
  responseDueDate: string | null
  template: { id: string; code: string } | null
}

export default async function CorrespondencesPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  const t = await getTranslations('correspondence')
  const tCommon = await getTranslations('common')
  const user = await getCurrentUser()
  const canSend = user?.permissions.includes('correspondences.validate') ?? false

  const correspondences = await apiFetch<Paginated<CorrespondenceRow>>(`/correspondences?pageSize=100`).catch(
    () => null,
  )
  const rows = correspondences?.data ?? []

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-900">{t('title')}</h2>
          <p className="mt-1 text-sm text-slate-500">{t('subtitle', { count: rows.length })}</p>
        </div>
        <Link href={`/${locale}/correspondences/new`} className="btn-primary">
          {t('new')}
        </Link>
      </div>

      {!correspondences ? (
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
                  <th className="th">{t('reference') ?? 'Réf.'}</th>
                  <th className="th">{t('recipient')}</th>
                  <th className="th">{t('subject')}</th>
                  <th className="th">{t('status')}</th>
                  <th className="th">{t('date')}</th>
                  <th className="th">{t('actions')}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50/60">
                    <td className="td font-medium text-slate-900">{row.reference}</td>
                    <td className="td text-slate-600">{row.recipientOrg}</td>
                    <td className="td text-slate-600 text-xs">{row.subjectFr}</td>
                    <td className="td">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${statusColor(row.status)}`}
                      >
                        {row.status}
                      </span>
                    </td>
                    <td className="td text-slate-600 text-sm">{formatDate(row.date, locale as 'fr' | 'ar')}</td>
                    <td className="td">
                      <div className="flex flex-wrap gap-2">
                        <Link href={`/${locale}/correspondences/${row.id}`} className="btn-ghost px-3 py-1.5 text-xs">
                          {t('view')}
                        </Link>
                        {canSend && row.status === 'draft' && <CorrespondenceSendAction locale={locale} id={row.id} />}
                      </div>
                    </td>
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

function statusColor(status: string) {
  switch (status) {
    case 'sent': return 'bg-emerald-50 text-emerald-700'
    case 'draft': return 'bg-amber-50 text-amber-700'
    default: return 'bg-slate-100 text-slate-500'
  }
}
