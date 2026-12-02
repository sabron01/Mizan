import { getTranslations } from 'next-intl/server'
import { formatDateTime, type Locale } from '@mizan/shared'

import { ApiError, apiFetch } from '@/lib/api'
import type { AuditRow, Paginated } from '@/lib/types'

const KNOWN_ACTIONS = [
  'auth.login',
  'auth.logout',
  'auth.login_failed',
  'auth.password_changed',
  'user.created',
  'user.updated',
  'user.deleted',
  'user.password_reset',
  'role.permissions_updated',
  'settings.updated',
]

const ENTITY_TYPES = ['user', 'role', 'settings', 'invoice', 'meter', 'place', 'reading']

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value
}

function startOfDay(value: string | undefined): string | undefined {
  if (!value) return undefined
  const date = new Date(`${value}T00:00:00.000Z`)
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString()
}

function endOfDay(value: string | undefined): string | undefined {
  if (!value) return undefined
  const date = new Date(`${value}T23:59:59.999Z`)
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString()
}

export default async function AuditPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const [{ locale }, sp] = await Promise.all([params, searchParams])
  const l = locale as Locale
  const t = await getTranslations('audit')
  const tCommon = await getTranslations('common')

  const page = Math.max(1, Number(first(sp.page) ?? 1) || 1)
  const action = first(sp.action)?.trim() ?? ''
  const entityType = first(sp.entityType)?.trim() ?? ''
  const q = first(sp.q)?.trim() ?? ''
  const rawFrom = first(sp.from) ?? ''
  const rawTo = first(sp.to) ?? ''

  const query = new URLSearchParams({ page: String(page), pageSize: '25' })
  if (action) query.set('action', action)
  if (entityType) query.set('entityType', entityType)
  if (q) query.set('q', q)
  const from = startOfDay(rawFrom)
  const to = endOfDay(rawTo)
  if (from) query.set('from', from)
  if (to) query.set('to', to)

  let data: Paginated<AuditRow> | null = null
  let denied = false
  try {
    data = await apiFetch<Paginated<AuditRow>>(`/audit-logs?${query.toString()}`)
  } catch (error) {
    if (error instanceof ApiError && error.status === 403) denied = true
  }

  const filterParams = new URLSearchParams()
  if (action) filterParams.set('action', action)
  if (entityType) filterParams.set('entityType', entityType)
  if (q) filterParams.set('q', q)
  if (rawFrom) filterParams.set('from', rawFrom)
  if (rawTo) filterParams.set('to', rawTo)

  function hrefFor(nextPage: number): string {
    const next = new URLSearchParams(filterParams)
    next.set('page', String(nextPage))
    return `/${locale}/audit?${next.toString()}`
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-semibold tracking-tight text-slate-900">{t('title')}</h2>
        <p className="mt-1 text-sm text-slate-500">{t('subtitle')}</p>
      </div>

      {denied ? (
        <div className="card p-8 text-center">
          <p className="text-sm font-medium text-slate-700">{t('accessDenied')}</p>
        </div>
      ) : (
        <>
          <form method="get" className="card grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-6">
            <div className="xl:col-span-2">
              <label htmlFor="q" className="label">
                {t('search')}
              </label>
              <input
                id="q"
                name="q"
                defaultValue={q}
                placeholder={t('searchHint')}
                className="input"
              />
            </div>

            <div>
              <label htmlFor="action" className="label">
                {t('action')}
              </label>
              <input
                id="action"
                name="action"
                defaultValue={action}
                list="audit-actions"
                className="input"
              />
              <datalist id="audit-actions">
                {KNOWN_ACTIONS.map((value) => (
                  <option key={value} value={value} />
                ))}
              </datalist>
            </div>

            <div>
              <label htmlFor="entityType" className="label">
                {t('entityType')}
              </label>
              <input
                id="entityType"
                name="entityType"
                defaultValue={entityType}
                list="audit-entities"
                className="input"
              />
              <datalist id="audit-entities">
                {ENTITY_TYPES.map((value) => (
                  <option key={value} value={value} />
                ))}
              </datalist>
            </div>

            <div>
              <label htmlFor="from" className="label">
                {t('from')}
              </label>
              <input id="from" name="from" type="date" defaultValue={rawFrom} className="input" />
            </div>

            <div>
              <label htmlFor="to" className="label">
                {t('to')}
              </label>
              <input id="to" name="to" type="date" defaultValue={rawTo} className="input" />
            </div>

            <div className="flex items-end gap-2 xl:col-span-6">
              <button type="submit" className="btn-primary">
                {t('apply')}
              </button>
              <a href={`/${locale}/audit`} className="btn-ghost">
                {t('resetFilters')}
              </a>
            </div>
          </form>

          <div className="card overflow-hidden">
            {!data || data.data.length === 0 ? (
              <p className="py-12 text-center text-sm text-slate-400">{t('empty')}</p>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr>
                        <th className="th whitespace-nowrap">{t('date')}</th>
                        <th className="th">{t('actor')}</th>
                        <th className="th">{t('action')}</th>
                        <th className="th">{t('entity')}</th>
                        <th className="th">{t('ip')}</th>
                        <th className="th">{t('details')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.data.map((row) => (
                        <tr key={row.id} className="align-top hover:bg-slate-50/60">
                          <td className="td whitespace-nowrap text-slate-500">
                            {formatDateTime(row.createdAt, l)}
                          </td>
                          <td className="td">
                            {row.actor ? (
                              <>
                                <span className="block font-medium text-slate-800">
                                  {row.actor.firstName} {row.actor.lastName}
                                </span>
                                <span className="block text-[11px] text-slate-500">
                                  {row.actor.email}
                                </span>
                              </>
                            ) : (
                              <span className="text-slate-500">{t('system')}</span>
                            )}
                          </td>
                          <td className="td">
                            <span className="inline-flex rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-medium text-slate-700">
                              {row.action}
                            </span>
                          </td>
                          <td className="td">
                            <span className="block text-slate-700">{row.entityType}</span>
                            {row.entityId && (
                              <code className="block max-w-[220px] truncate font-mono text-[10px] text-slate-400">
                                {row.entityId}
                              </code>
                            )}
                          </td>
                          <td className="td whitespace-nowrap font-mono text-[11px] text-slate-500">
                            {row.ip ?? '—'}
                          </td>
                          <td className="td">
                            {row.before || row.after ? (
                              <details>
                                <summary className="cursor-pointer text-xs font-medium text-brand-700">
                                  {t('details')}
                                </summary>
                                <div className="mt-2 space-y-2">
                                  {row.before ? (
                                    <div>
                                      <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                                        {t('before')}
                                      </p>
                                      <pre className="max-w-[360px] overflow-auto rounded-lg bg-slate-50 p-2 text-[10px] leading-relaxed text-slate-600">
                                        {JSON.stringify(row.before, null, 2)}
                                      </pre>
                                    </div>
                                  ) : null}
                                  {row.after ? (
                                    <div>
                                      <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                                        {t('after')}
                                      </p>
                                      <pre className="max-w-[360px] overflow-auto rounded-lg bg-slate-50 p-2 text-[10px] leading-relaxed text-slate-600">
                                        {JSON.stringify(row.after, null, 2)}
                                      </pre>
                                    </div>
                                  ) : null}
                                </div>
                              </details>
                            ) : (
                              <span className="text-slate-300">—</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-100 px-4 py-3 text-xs text-slate-500 sm:flex-row">
                  <span>{t('count', { count: data.meta.total })}</span>
                  <div className="flex items-center gap-3">
                    {data.meta.page > 1 ? (
                      <a href={hrefFor(data.meta.page - 1)} className="font-medium text-brand-700">
                        ← {tCommon('previous')}
                      </a>
                    ) : (
                      <span className="text-slate-300">← {tCommon('previous')}</span>
                    )}
                    <span>
                      {data.meta.page} / {data.meta.totalPages}
                    </span>
                    {data.meta.page < data.meta.totalPages ? (
                      <a href={hrefFor(data.meta.page + 1)} className="font-medium text-brand-700">
                        {tCommon('next')} →
                      </a>
                    ) : (
                      <span className="text-slate-300">{tCommon('next')} →</span>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>
        </>
      )}
    </div>
  )
}
