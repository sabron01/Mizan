import { getTranslations } from 'next-intl/server'
import { apiFetch } from '@/lib/api'
import { getCurrentUser } from '@/lib/current-user'
import { formatDate } from '@mizan/shared'
import { ImportValidator } from './import-validator'

interface BackupEntry {
  id: string
  createdAt: string
  actorId: string | null
  after: { version?: string; counts?: Record<string, number> } | null
}

export default async function BackupsPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  const l = locale as 'fr' | 'ar'
  const t = await getTranslations('backups')
  const user = await getCurrentUser()
  const canManage = user?.permissions.includes('backups.manage') ?? false

  const entries = canManage ? await apiFetch<BackupEntry[]>('/backups').catch(() => null) : []

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-semibold tracking-tight text-slate-900">{t('title')}</h2>
        <p className="mt-1 text-sm text-slate-500">{t('subtitle')}</p>
      </div>

      {!canManage ? (
        <div className="card py-12 text-center text-sm text-slate-500">{t('forbidden')}</div>
      ) : (
        <>
          <div className="card p-5">
            <h3 className="mb-1 text-sm font-semibold text-slate-800">{t('exportTitle')}</h3>
            <p className="mb-4 text-xs text-slate-500">{t('exportHint')}</p>
            <a href="/api/backups/export" className="btn-primary" download>
              {t('export')}
            </a>
          </div>

          <ImportValidator locale={locale} />

          <div className="card overflow-hidden">
            <div className="border-b border-slate-100 px-5 py-4">
              <h3 className="text-sm font-semibold text-slate-800">{t('history')}</h3>
            </div>
            {!entries || entries.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-slate-500">{t('empty')}</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr>
                      <th className="th">{t('date')}</th>
                      <th className="th">{t('version')}</th>
                      <th className="th">{t('counts')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {entries.map((entry) => (
                      <tr key={entry.id} className="hover:bg-slate-50/60">
                        <td className="td text-slate-600 text-sm">{formatDate(entry.createdAt, l)}</td>
                        <td className="td text-slate-600 text-sm">{entry.after?.version ?? '—'}</td>
                        <td className="td text-slate-600 text-sm">
                          {entry.after?.counts
                            ? Object.entries(entry.after.counts)
                                .map(([table, count]) => `${table}: ${count}`)
                                .join(' · ')
                            : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}
