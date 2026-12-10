import { getTranslations } from 'next-intl/server'
import { apiFetch } from '@/lib/api'
import { getCurrentUser } from '@/lib/current-user'
import { createAnomalyAction, transitionAnomalyAction } from './anomaly-actions'

interface MeterOption { id: string; code: string; sonedeNumber: string | null }
interface AnomalyRow {
  id: string
  type: string
  description: string
  status: 'new' | 'in_progress' | 'pending_validation' | 'closed' | 'rejected'
  createdAt: string
  closedAt: string | null
  meter: MeterOption
  createdBy: { id: string; firstName: string; lastName: string } | null
  events: { id: string; eventType: string; oldStatus: string | null; newStatus: string | null; comment: string | null; createdAt: string; actor: { firstName: string; lastName: string } | null }[]
}

const STATUS_LABEL: Record<string, string> = {
  new: 'new', in_progress: 'inProgress', pending_validation: 'pendingValidation', closed: 'closed', rejected: 'rejected',
}

export default async function AnomaliesPage({ params, searchParams }: {
  params: Promise<{ locale: string }>
  searchParams: Promise<{ status?: string; q?: string }>
}) {
  const { locale } = await params
  const filters = await searchParams
  const user = await getCurrentUser()
  const t = await getTranslations('anomalies')
  const canProcess = user?.permissions.includes('anomalies.update') ?? false
  const canValidate = user?.permissions.includes('anomalies.validate') ?? false
  const query = new URLSearchParams({ pageSize: '100' })
  if (filters.status) query.set('status', filters.status)
  if (filters.q?.trim()) query.set('q', filters.q.trim())
  const [result, metersResult] = await Promise.all([
    apiFetch<{ data: AnomalyRow[]; meta: { total: number } }>(`/anomalies?${query}`).catch(() => null),
    canProcess ? apiFetch<{ data: MeterOption[] }>('/meters?pageSize=100').catch(() => null) : Promise.resolve(null),
  ])
  const rows = result?.data ?? []
  const meters = metersResult?.data ?? []
  const labels: Record<string, string> = { new: t('new'), in_progress: t('inProgress'), pending_validation: t('pendingValidation'), closed: t('closed'), rejected: t('rejected') }
  const actionLabels: Record<string, string> = { in_progress: t('action_in_progress'), pending_validation: t('action_pending_validation'), closed: t('action_closed'), rejected: t('action_rejected') }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-semibold tracking-tight text-slate-900">{t('title')}</h2>
        <p className="mt-1 text-sm text-slate-500">{t('subtitle', { count: result?.meta.total ?? 0 })}</p>
      </div>

      <form method="get" className="card flex flex-wrap items-end gap-3 p-4">
        <label className="label min-w-48 flex-1">{t('search')}
          <input name="q" defaultValue={filters.q ?? ''} className="input mt-1" placeholder={t('searchPlaceholder')} />
        </label>
        <label className="label min-w-48">{t('status')}
          <select name="status" defaultValue={filters.status ?? ''} className="input mt-1">
            <option value="">{t('allStatuses')}</option>
            {Object.entries(labels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <button className="btn-primary" type="submit">{t('filter')}</button>
      </form>

      {canProcess && (
        <section className="card space-y-3 p-4">
          <h3 className="font-semibold text-slate-900">{t('createTitle')}</h3>
          <form action={createAnomalyAction.bind(null, locale)} className="grid gap-3 md:grid-cols-2">
            <label className="label">{t('meter')}
              <select name="meterId" required className="input mt-1">
                <option value="">{t('selectMeter')}</option>
                {meters.map((meter) => <option key={meter.id} value={meter.id}>{meter.code}{meter.sonedeNumber ? ` · ${meter.sonedeNumber}` : ''}</option>)}
              </select>
            </label>
            <label className="label">{t('type')}
              <input name="type" required maxLength={80} className="input mt-1" placeholder={t('typePlaceholder')} />
            </label>
            <label className="label md:col-span-2">{t('description')}
              <textarea name="description" required minLength={5} maxLength={3000} rows={3} className="input mt-1" />
            </label>
            <div className="md:col-span-2"><button className="btn-primary" type="submit">{t('create')}</button></div>
          </form>
        </section>
      )}

      {!result ? <div className="card p-8 text-center text-sm text-rose-600">{t('unavailable')}</div> :
        rows.length === 0 ? <div className="card p-8 text-center text-sm text-slate-500">{t('empty')}</div> :
        <div className="space-y-3">
          {rows.map((anomaly) => {
            const nextStatuses = canValidate && anomaly.status === 'pending_validation'
              ? ['closed', 'rejected']
              : canProcess && anomaly.status === 'new' ? ['in_progress']
              : canProcess && anomaly.status === 'in_progress' ? ['pending_validation']
              : canProcess && anomaly.status === 'rejected' ? ['in_progress'] : []
            return (
              <article key={anomaly.id} className="card space-y-3 p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-slate-900">{anomaly.type} <span className="font-normal text-slate-500">· {anomaly.meter.code}</span></p>
                    <p className="mt-1 text-sm text-slate-600">{anomaly.description}</p>
                  </div>
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">{labels[anomaly.status]}</span>
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                  <span>{t('createdAt')}: {new Date(anomaly.createdAt).toLocaleDateString(locale)}</span>
                  {anomaly.createdBy && <span>{t('createdBy')}: {anomaly.createdBy.firstName} {anomaly.createdBy.lastName}</span>}
                </div>
                {anomaly.events.length > 0 && (
                  <details className="text-sm">
                    <summary className="cursor-pointer font-medium text-slate-700">{t('history')} ({anomaly.events.length})</summary>
                    <ol className="mt-2 space-y-2 border-s border-slate-200 ps-4">
                      {anomaly.events.map((event) => <li key={event.id} className="text-xs text-slate-600">
                        <span className="font-medium">{event.actor ? `${event.actor.firstName} ${event.actor.lastName}` : t('system')}</span>
                        {' · '}{new Date(event.createdAt).toLocaleString(locale)}
                        {event.comment && <p className="mt-0.5">{event.comment}</p>}
                      </li>)}
                    </ol>
                  </details>
                )}
                {nextStatuses.length > 0 && (
                  <div className="border-t border-slate-100 pt-3">
                    {nextStatuses.map((next) => <form key={next} action={transitionAnomalyAction.bind(null, locale, anomaly.id)} className="flex flex-wrap items-end gap-2">
                      <input type="hidden" name="status" value={next} />
                      <label className="label min-w-56 flex-1">{next === 'closed' ? t('validationComment') : next === 'rejected' ? t('rejectionReason') : t('actionComment')}
                        <input name="comment" required minLength={1} maxLength={2000} className="input mt-1" placeholder={t('commentPlaceholder')} />
                      </label>
                      <button type="submit" className={next === 'rejected' ? 'btn-ghost' : 'btn-primary'}>{actionLabels[next]}</button>
                    </form>)}
                  </div>
                )}
              </article>
            )
          })}
        </div>
      }
    </div>
  )
}
