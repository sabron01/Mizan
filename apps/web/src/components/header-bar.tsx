'use client'

import { useTranslations } from 'next-intl'
import { usePathname } from '@/i18n/navigation'
import { logoutAction } from '@/lib/actions'
import { LocaleSwitcher } from './locale-switcher'
import { Icon } from './icons'

const TITLES: Record<string, string> = {
  '/dashboard': 'dashboard',
  '/meters': 'meters',
  '/map': 'map',
  '/invoices': 'invoices',
  '/sanitation': 'sanitation',
  '/reconciliation': 'reconciliation',
  '/reports': 'reports',
  '/correspondences': 'correspondences',
  '/users': 'users',
  '/roles': 'roles',
  '/audit': 'audit',
  '/settings': 'settings',
}

export function HeaderBar({
  locale,
  firstName,
  lastName,
  email,
  roles,
}: {
  locale: string
  firstName: string
  lastName: string
  email: string
  roles: string[]
}) {
  const t = useTranslations('nav')
  const tCommon = useTranslations('common')
  const pathname = usePathname()

  const key = Object.keys(TITLES).find(
    (href) => pathname === href || pathname.startsWith(`${href}/`),
  )
  const title = key ? t(TITLES[key]) : tCommon('appName')
  const initials = `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase()

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/85 px-4 backdrop-blur sm:px-6 lg:px-8">
      <div className="flex items-center gap-3">
        <span className="grid h-9 w-9 place-items-center rounded-lg bg-brand-50 text-brand-700 lg:hidden">
          <Icon name="droplet" className="h-4 w-4" />
        </span>
        <h1 className="text-base font-semibold text-slate-900 sm:text-lg">{title}</h1>
      </div>

      <div className="flex items-center gap-3">
        <LocaleSwitcher />

        <div className="hidden items-center gap-2.5 sm:flex">
          <span className="grid h-9 w-9 place-items-center rounded-full bg-slate-900 text-xs font-semibold text-white">
            {initials}
          </span>
          <span className="leading-tight">
            <span className="block text-sm font-medium text-slate-800">
              {firstName} {lastName}
            </span>
            <span className="block text-[11px] text-slate-500">{email}</span>
          </span>
        </div>

        <form action={logoutAction.bind(null, locale)}>
          <button
            type="submit"
            title={tCommon('logout')}
            aria-label={tCommon('logout')}
            className="grid h-9 w-9 place-items-center rounded-lg border border-slate-200 text-slate-500 transition-colors hover:bg-slate-50 hover:text-slate-800"
          >
            <Icon name="logout" className="h-4 w-4" />
          </button>
        </form>
      </div>
    </header>
  )
}
