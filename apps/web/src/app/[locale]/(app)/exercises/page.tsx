import { getTranslations } from 'next-intl/server'
import { apiFetch } from '@/lib/api'
import { getCurrentUser } from '@/lib/current-user'
import { formatDate } from '@mizan/shared'
import { ExerciseForm } from './exercise-form'
import { ExerciseStatusAction } from './exercise-status-action'

interface ExerciseRow {
  id: string
  year: number
  label: string
  status: 'open' | 'closed'
  openedAt: string
  closedAt: string | null
  closedBy: string | null
  periods: Array<{ id: string; code: string; labelFr: string; labelAr: string; status: string }>
}

export default async function ExercisesPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  const l = locale as 'fr' | 'ar'
  const t = await getTranslations('exercises')
  const user = await getCurrentUser()
  const canManage = user?.permissions.includes('exercises.manage') ?? false

  const exercises = await apiFetch<ExerciseRow[]>('/exercises').catch(() => null)
  const rows = exercises ?? []

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-900">{t('title')}</h2>
          <p className="mt-1 text-sm text-slate-500">{t('subtitle', { count: rows.length })}</p>
        </div>
      </div>

      {canManage && <ExerciseForm locale={locale} />}

      {!exercises ? (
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
                  <th className="th">{t('year')}</th>
                  <th className="th">{t('label')}</th>
                  <th className="th">{t('status')}</th>
                  <th className="th">{t('openedAt')}</th>
                  <th className="th">{t('closedAt')}</th>
                  <th className="th">{t('periods')}</th>
                  {canManage && <th className="th">{t('actions')}</th>}
                </tr>
              </thead>
              <tbody>
                {rows.map((exercise) => (
                  <tr key={exercise.id} className="hover:bg-slate-50/60">
                    <td className="td font-medium text-slate-900">{exercise.year}</td>
                    <td className="td text-slate-600">{exercise.label}</td>
                    <td className="td">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          exercise.status === 'open'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {exercise.status === 'open' ? t('status_open') : t('status_closed')}
                      </span>
                    </td>
                    <td className="td text-slate-600 text-sm">{formatDate(exercise.openedAt, l)}</td>
                    <td className="td text-slate-600 text-sm">
                      {exercise.closedAt ? formatDate(exercise.closedAt, l) : '—'}
                    </td>
                    <td className="td text-slate-600 text-sm">{exercise.periods?.length ?? 0}</td>
                    {canManage && (
                      <td className="td">
                        <ExerciseStatusAction locale={locale} id={exercise.id} status={exercise.status} />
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
