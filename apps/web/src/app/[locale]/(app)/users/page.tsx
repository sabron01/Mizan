import { getTranslations } from 'next-intl/server'
import { formatDate, type Locale } from '@mizan/shared'

import { apiFetch } from '@/lib/api'
import type { Paginated, RoleRow, UserRow } from '@/lib/types'
import { CreateUserForm } from './create-user-form'

export default async function UsersPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  const l = locale as Locale
  const t = await getTranslations('users')
  const tCommon = await getTranslations('common')

  const [users, roles] = await Promise.all([
    apiFetch<Paginated<UserRow>>('/users?pageSize=50').catch(() => null),
    apiFetch<RoleRow[]>('/roles').catch(() => []),
  ])

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-900">{t('title')}</h2>
          <p className="mt-1 text-sm text-slate-500">{t('subtitle')}</p>
        </div>
        <CreateUserForm
          locale={locale}
          roles={roles.map((role) => ({
            code: role.code,
            labelFr: role.labelFr,
            labelAr: role.labelAr,
          }))}
        />
      </div>

      <div className="card overflow-hidden">
        {!users || users.data.length === 0 ? (
          <p className="py-12 text-center text-sm text-slate-400">{t('empty')}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  <th className="th">{tCommon('name')}</th>
                  <th className="th">{t('email')}</th>
                  <th className="th">{t('roles')}</th>
                  <th className="th">{t('status')}</th>
                  <th className="th">{t('lastLogin')}</th>
                </tr>
              </thead>
              <tbody>
                {users.data.map((user) => (
                  <tr key={user.id} className="hover:bg-slate-50/60">
                    <td className="td">
                      <div className="flex items-center gap-2.5">
                        <span className="grid h-8 w-8 place-items-center rounded-full bg-slate-900 text-[11px] font-semibold text-white">
                          {user.firstName.charAt(0)}
                          {user.lastName.charAt(0)}
                        </span>
                        <span className="font-medium text-slate-900">
                          {user.firstName} {user.lastName}
                        </span>
                      </div>
                    </td>
                    <td className="td text-slate-600">{user.email}</td>
                    <td className="td">
                      <div className="flex flex-wrap gap-1">
                        {user.roles.map((role) => (
                          <span
                            key={role.code}
                            className="inline-flex rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600"
                          >
                            {l === 'ar' ? role.labelAr : role.labelFr}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="td">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          user.isActive
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            user.isActive ? 'bg-emerald-500' : 'bg-slate-400'
                          }`}
                        />
                        {user.isActive ? t('active') : t('inactive')}
                      </span>
                    </td>
                    <td className="td whitespace-nowrap text-slate-500">
                      {user.lastLoginAt ? formatDate(user.lastLoginAt, l) : t('never')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
