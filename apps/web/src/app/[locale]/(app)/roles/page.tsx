import { getTranslations } from 'next-intl/server'
import type { Locale } from '@mizan/shared'

import { apiFetch } from '@/lib/api'
import { getCurrentUser } from '@/lib/current-user'
import type { PermissionGroup, RoleRow } from '@/lib/types'
import { PermissionMatrix } from './permission-matrix'

export default async function RolesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  const l = locale as Locale
  const t = await getTranslations('roles')

  const [roles, groups, me] = await Promise.all([
    apiFetch<RoleRow[]>('/roles').catch(() => [] as RoleRow[]),
    apiFetch<PermissionGroup[]>('/permissions').catch(() => [] as PermissionGroup[]),
    getCurrentUser(),
  ])

  const canManage = me?.permissions.includes('roles.manage') ?? false

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-semibold tracking-tight text-slate-900">{t('title')}</h2>
        <p className="mt-1 text-sm text-slate-500">{t('subtitle')}</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {roles.map((role) => (
          <div key={role.code} className="card p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  {l === 'ar' ? role.labelAr : role.labelFr}
                </p>
                <p className="mt-0.5 font-mono text-[11px] text-slate-400">{role.code}</p>
              </div>
              <span className="rounded-md bg-brand-50 px-2 py-0.5 text-[11px] font-medium text-brand-700">
                {role.permissions.length} {t('permissions').toLowerCase()}
              </span>
            </div>
            <p className="mt-3 text-xs text-slate-500">
              {t('users')} : <span className="font-medium text-slate-700">{role.userCount}</span>
            </p>
          </div>
        ))}
      </div>

      <PermissionMatrix
        locale={locale}
        roles={roles}
        groups={groups}
        canManage={canManage}
      />
    </div>
  )
}
