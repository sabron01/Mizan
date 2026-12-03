import { getTranslations } from 'next-intl/server'
import { apiFetch } from '@/lib/api'
import { getCurrentUser } from '@/lib/current-user'
import { SettingsForm } from './settings-form'

export default async function SettingsPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  const t = await getTranslations('settings')
  const user = await getCurrentUser()
  const canManage = user?.permissions.includes('settings.manage') ?? false

  const settings = await apiFetch<Record<string, unknown>>('/settings').catch(() => null)

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-semibold tracking-tight text-slate-900">{t('title')}</h2>
        <p className="mt-1 text-sm text-slate-500">{t('subtitle')}</p>
      </div>

      {!settings ? (
        <div className="card py-12 text-center text-sm text-slate-500">{t('unavailable')}</div>
      ) : (
        <SettingsForm locale={locale} settings={settings} editable={canManage} />
      )}
    </div>
  )
}
