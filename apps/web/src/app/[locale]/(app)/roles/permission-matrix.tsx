'use client'

import { Fragment, useState, useTransition } from 'react'
import { useTranslations } from 'next-intl'
import type { Locale } from '@mizan/shared'

import { Icon } from '@/components/icons'
import type { PermissionGroup, RoleRow } from '@/lib/types'
import { saveRolePermissionsAction } from './actions'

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

interface Feedback {
  role: string
  ok: boolean
  text: string
}

export function PermissionMatrix({
  locale,
  roles,
  groups,
  canManage,
}: {
  locale: string
  roles: RoleRow[]
  groups: PermissionGroup[]
  canManage: boolean
}) {
  const t = useTranslations('roles')
  const tCommon = useTranslations('common')
  const l = locale as Locale

  const [permissions, setPermissions] = useState<Record<string, string[]>>(() =>
    Object.fromEntries(roles.map((role) => [role.code, [...role.permissions]])),
  )
  const [dirty, setDirty] = useState<Set<string>>(new Set())
  const [feedback, setFeedback] = useState<Feedback | null>(null)
  const [pendingRole, setPendingRole] = useState<string | null>(null)
  const [, startTransition] = useTransition()

  function toggle(roleCode: string, permissionCode: string) {
    if (!canManage) return
    setFeedback(null)
    setPermissions((current) => {
      const currentPermissions = current[roleCode] ?? []
      const next = currentPermissions.includes(permissionCode)
        ? currentPermissions.filter((code) => code !== permissionCode)
        : [...currentPermissions, permissionCode]
      return { ...current, [roleCode]: next }
    })
    setDirty((current) => new Set(current).add(roleCode))
  }

  function save(roleCode: string) {
    setPendingRole(roleCode)
    startTransition(async () => {
      const result = await saveRolePermissionsAction(
        locale,
        roleCode,
        permissions[roleCode] ?? [],
      )
      setPendingRole(null)
      if (result.ok) {
        setDirty((current) => {
          const next = new Set(current)
          next.delete(roleCode)
          return next
        })
        setFeedback({ role: roleCode, ok: true, text: t('saved') })
      } else {
        setFeedback({
          role: roleCode,
          ok: false,
          text: result.error === 'ADMIN_MATRIX_PROTECTED' ? t('errorProtected') : t('error'),
        })
      }
    })
  }

  return (
    <div className="space-y-3">
      <p className="text-xs text-slate-500">{canManage ? t('editHint') : t('readOnly')}</p>

      <div className="card overflow-hidden">
        <div className="max-h-[680px] overflow-auto">
          <table className="w-full">
            <thead className="sticky top-0 z-10 bg-white">
              <tr>
                <th className="th min-w-[260px]">{tCommon('name')}</th>
                {roles.map((role) => {
                  const isDirty = dirty.has(role.code)
                  const roleFeedback = feedback?.role === role.code ? feedback : null
                  return (
                    <th key={role.code} className="th min-w-[130px] text-center align-top">
                      <span className="block text-[11px] font-semibold text-slate-700">
                        {l === 'ar' ? role.labelAr : role.labelFr}
                      </span>
                      <span className="mt-0.5 block font-mono text-[10px] font-normal text-slate-400">
                        {role.code}
                      </span>
                      {canManage && (
                        <button
                          type="button"
                          onClick={() => save(role.code)}
                          disabled={!isDirty || pendingRole === role.code}
                          className={`mt-1.5 inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-medium transition-colors ${
                            isDirty
                              ? 'bg-brand-600 text-white hover:bg-brand-700'
                              : 'bg-slate-100 text-slate-400'
                          } disabled:cursor-not-allowed`}
                        >
                          {pendingRole === role.code
                            ? t('saving')
                            : isDirty
                              ? tCommon('save')
                              : t('saved')}
                        </button>
                      )}
                      {roleFeedback && (
                        <span
                          className={`mt-1 block text-[10px] ${
                            roleFeedback.ok ? 'text-emerald-600' : 'text-rose-600'
                          }`}
                        >
                          {roleFeedback.text}
                        </span>
                      )}
                    </th>
                  )
                })}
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
                        const granted = (permissions[role.code] ?? []).includes(permission.code)
                        return (
                          <td key={`${role.code}-${permission.code}`} className="td text-center">
                            {canManage ? (
                              <input
                                type="checkbox"
                                checked={granted}
                                onChange={() => toggle(role.code, permission.code)}
                                aria-label={`${role.code} — ${permission.code}`}
                                className="h-4 w-4 cursor-pointer rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                              />
                            ) : granted ? (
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
