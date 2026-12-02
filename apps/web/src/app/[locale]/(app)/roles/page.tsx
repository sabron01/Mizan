import { Fragment } from 'react'
import { getTranslations } from 'next-intl/server'
import type { Locale } from '@mizan/shared'

import { Icon } from '@/components/icons'
import { apiFetch } from '@/lib/api'
import type { PermissionGroup, RoleRow } from '@/lib/types'

const MODULE_LABELS: Record<string, { fr: string; ar: string }> = {
  users: { fr: 'Utilisateurs', ar: 'المستخدمون' },
  roles: { fr: 'Rôles', ar: 'الأدوار' },
  settings: { fr: 'Paramètres', ar: 'الإعدادات' },
  audit: { fr: 'Audit', ar: 'التدقيق' },
  backups: { fr: 'Sauvegardes', ar: 'النسخ الاحتياطية' },
  exercises: { fr: 'Exercices', ar: 'السنوات المالية' },
  periods: { fr: 'Périodes', ar: 'الفترات' },
  categories: { fr: 'Catégories', ar: 'الأصناف' },
  tariffs: { fr: 'Tarifs', ar: 'التعريفات' },
  places: { fr: 'Lieux', ar: 'المواقع' },
  meters: { fr: 'Compteurs', ar: 'العدادات' },
  readings: { fr: 'Relevés', ar: 'القراءات' },
  map: { fr: 'Cartographie', ar: 'الخريطة' },
  invoices: { fr: 'Factures', ar: 'الفواتير' },
  sanitation: { fr: 'Assainissement', ar: 'التطهير' },
  reconciliation: { fr: 'Rapprochement', ar: 'المطابقة' },
  reports: { fr: 'Rapports', ar: 'التقارير' },
  correspondences: { fr: 'Correspondances', ar: 'المراسلات' },
  files: { fr: 'Fichiers', ar: 'الملفات' },
  notifications: { fr: 'Notifications', ar: 'الإشعارات' },
}

export default async function RolesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  const l = locale as Locale
  const t = await getTranslations('roles')
  const tCommon = await getTranslations('common')

  const [roles, groups] = await Promise.all([
    apiFetch<RoleRow[]>('/roles').catch(() => [] as RoleRow[]),
    apiFetch<PermissionGroup[]>('/permissions').catch(() => [] as PermissionGroup[]),
  ])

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

      <div className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h3 className="text-sm font-semibold text-slate-800">{t('permissions')}</h3>
          <span className="text-xs text-slate-400">{t('readOnly')}</span>
        </div>

        <div className="max-h-[640px] overflow-auto">
          <table className="w-full">
            <thead className="sticky top-0 z-10 bg-white">
              <tr>
                <th className="th min-w-[240px]">{tCommon('name')}</th>
                {roles.map((role) => (
                  <th key={role.code} className="th text-center">
                    {l === 'ar' ? role.labelAr : role.labelFr}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {groups.map((group) => (
                <Fragment key={group.module}>
                  <tr>
                    <td
                      colSpan={roles.length + 1}
                      className="border-b border-slate-100 bg-slate-50/80 px-4 py-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500"
                    >
                      {MODULE_LABELS[group.module]?.[l] ?? group.module}
                    </td>
                  </tr>
                  {group.permissions.map((permission) => (
                    <tr key={permission.code} className="hover:bg-slate-50/50">
                      <td className="td">
                        <span className="block text-slate-700">
                          {l === 'ar' ? permission.labelAr : permission.labelFr}
                        </span>
                        <span className="block font-mono text-[10px] text-slate-400">
                          {permission.code}
                        </span>
                      </td>
                      {roles.map((role) => {
                        const granted = role.permissions.includes(permission.code)
                        return (
                          <td key={`${role.code}-${permission.code}`} className="td text-center">
                            {granted ? (
                              <span className="inline-grid h-5 w-5 place-items-center rounded-full bg-brand-50 text-brand-600">
                                <Icon name="check" className="h-3 w-3" />
                              </span>
                            ) : (
                              <span className="text-slate-300">—</span>
                            )}
                          </td>
                        )
                      })}
                    </tr>
                  ))}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
