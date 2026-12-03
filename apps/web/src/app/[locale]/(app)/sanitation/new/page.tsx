import { getTranslations } from 'next-intl/server'
import { apiFetch } from '@/lib/api'
import { getCurrentUser } from '@/lib/current-user'
import type { InvoiceRow, MeterRow, Paginated } from '@/lib/types'
import { SanitationAlertForm } from '../sanitation-alert-form'

export default async function SanitationNewPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  const t = await getTranslations('sanitation')
  const user = await getCurrentUser()
  const canUpdate = user?.permissions.includes('sanitation.update') ?? false

  if (!canUpdate) {
    return <div className="card py-12 text-center">{t('unavailable')}</div>
  }

  const invoices = await apiFetch<Paginated<InvoiceRow>>(`/invoices?pageSize=200`).catch(() => null)
  const meters = await apiFetch<Paginated<MeterRow>>(`/meters?pageSize=200`).catch(() => null)

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-semibold tracking-tight text-slate-900">{t('newAlert')}</h2>
        <p className="mt-1 text-sm text-slate-500">{t('subtitle', { count: 0 })}</p>
      </div>
      <SanitationAlertForm locale={locale} invoices={invoices?.data ?? []} meters={meters?.data ?? []} />
    </div>
  )
}
