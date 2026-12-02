'use client'

import { useLocale } from 'next-intl'
import { Link, usePathname } from '@/i18n/navigation'
import { routing } from '@/i18n/routing'

export function LocaleSwitcher() {
  const locale = useLocale()
  const pathname = usePathname()

  return (
    <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-0.5">
      {routing.locales.map((item) => {
        const active = item === locale
        return (
          <Link
            key={item}
            href={pathname}
            locale={item}
            className={`rounded-md px-2.5 py-1 text-xs font-semibold uppercase transition-colors ${
              active ? 'bg-brand-600 text-white' : 'text-slate-500 hover:bg-slate-100'
            }`}
          >
            {item}
          </Link>
        )
      })}
    </div>
  )
}
