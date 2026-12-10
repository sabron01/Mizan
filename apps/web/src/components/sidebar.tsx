'use client'

import { useTranslations } from 'next-intl'
import { Link, usePathname } from '@/i18n/navigation'
import { Brand } from './brand'
import { Icon, type IconName } from './icons'

interface NavItem {
  href: string
  labelKey: string
  icon: IconName
  permission?: string
}

interface NavSection {
  key: string
  items: NavItem[]
}

const SECTIONS: NavSection[] = [
  {
    key: 'pilotage',
    items: [{ href: '/dashboard', labelKey: 'dashboard', icon: 'dashboard', permission: 'reports.read' }],
  },
  {
    key: 'park',
    items: [
      { href: '/meters', labelKey: 'meters', icon: 'meter', permission: 'meters.read' },
      { href: '/map', labelKey: 'map', icon: 'map', permission: 'map.read' },
      { href: '/readings', labelKey: 'readings', icon: 'droplet', permission: 'readings.read' },
    ],
  },
  {
    key: 'billing',
    items: [
      { href: '/billing-periods', labelKey: 'periods', icon: 'clock', permission: 'periods.read' },
      { href: '/meter-billing-schedules', labelKey: 'meterSchedules', icon: 'clock', permission: 'meters.read' },
      { href: '/invoices', labelKey: 'invoices', icon: 'invoice', permission: 'invoices.read' },
      { href: '/sanitation', labelKey: 'sanitation', icon: 'alert', permission: 'sanitation.read' },
      { href: '/anomalies', labelKey: 'anomalies', icon: 'alert', permission: 'anomalies.read' },
      {
        href: '/reconciliation',
        labelKey: 'reconciliation',
        icon: 'scale',
        permission: 'reconciliation.read',
      },
    ],
  },
  {
    key: 'documents',
    items: [
      { href: '/reports', labelKey: 'reports', icon: 'chart', permission: 'reports.read' },
      {
        href: '/correspondences',
        labelKey: 'correspondences',
        icon: 'mail',
        permission: 'correspondences.read',
      },
    ],
  },
  {
    key: 'admin',
    items: [
      { href: '/users', labelKey: 'users', icon: 'users', permission: 'users.read' },
      { href: '/roles', labelKey: 'roles', icon: 'shield', permission: 'roles.read' },
      { href: '/exercises', labelKey: 'exercises', icon: 'clock', permission: 'exercises.read' },
      { href: '/tariffs', labelKey: 'tariffs', icon: 'scale', permission: 'tariffs.read' },
      { href: '/quality', labelKey: 'quality', icon: 'alert', permission: 'settings.read' },
      { href: '/trash', labelKey: 'trash', icon: 'history', permission: 'trash.read' },
      { href: '/backups', labelKey: 'backups', icon: 'shield', permission: 'backups.manage' },
      { href: '/audit', labelKey: 'audit', icon: 'history', permission: 'audit.read' },
      { href: '/settings', labelKey: 'settings', icon: 'settings', permission: 'settings.read' },
    ],
  },
]

export function Sidebar({ permissions }: { permissions: string[] }) {
  const t = useTranslations('nav')
  const tSections = useTranslations('sections')
  const pathname = usePathname()
  const allowed = new Set(permissions)

  return (
    <aside className="fixed inset-y-0 start-0 z-30 hidden w-64 flex-col border-e border-slate-200 bg-white lg:flex">
      <div className="flex h-16 items-center border-b border-slate-100 px-5">
        <Brand />
      </div>

      <nav aria-label={t('primary')} className="flex-1 space-y-6 overflow-y-auto px-3 py-5">
        {SECTIONS.map((section) => {
          const items = section.items.filter(
            (item) => !item.permission || allowed.has(item.permission),
          )
          if (items.length === 0) return null

          return (
            <div key={section.key}>
              <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-widest text-slate-400">
                {tSections(section.key)}
              </p>
              <ul className="space-y-1">
                {items.map((item) => {
                  const active =
                    pathname === item.href || pathname.startsWith(`${item.href}/`)
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        className={`group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                          active
                            ? 'bg-brand-50 text-brand-800'
                            : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                        }`}
                      >
                        <Icon
                          name={item.icon}
                          className={`h-[18px] w-[18px] ${
                            active ? 'text-brand-600' : 'text-slate-400 group-hover:text-slate-500'
                          }`}
                        />
                        <span>{t(item.labelKey)}</span>
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </div>
          )
        })}
      </nav>

      <div className="border-t border-slate-100 p-3">
        <div className="rounded-lg bg-slate-50 px-3 py-2.5">
          <p className="text-xs font-semibold text-slate-700">Municipalité de Tataouine</p>
          <p className="mt-0.5 font-arabic text-[11px] text-slate-500">بلدية تطاوين</p>
        </div>
      </div>
    </aside>
  )
}
