'use client'

import { useTranslations } from 'next-intl'

export function PrintButton() {
  const t = useTranslations('inventory')
  return (
    <button type="button" onClick={() => window.print()} className="btn-primary print:hidden">
      {t('print')}
    </button>
  )
}
