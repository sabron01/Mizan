import { getTranslations } from 'next-intl/server'
import { apiFetch } from '@/lib/api'
import { getCurrentUser } from '@/lib/current-user'
import type { MeterRow, Paginated } from '@/lib/types'
import { InvoiceForm } from '../invoice-form'

interface PeriodOption {
  id: string
  code: string
  labelFr: string
  labelAr: string | null
  status: string
  exerciseId: string
}

interface TariffOption {
  categoryId: string
  exerciseId: string
  pricePerM3: string
  sanitationRate: string
  fixedFee: string
  validFrom: string
  validTo: string | null
}

export default async function NewInvoicePage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  const t = await getTranslations('invoices')
  const common = await getTranslations('common')
  const user = await getCurrentUser()
  const canCreate = user?.permissions.includes('invoices.create') ?? false

  if (!canCreate) {
    return <div className="card py-12 text-center text-sm text-slate-500">{common('forbidden')}</div>
  }

  const [meters, periods, tariffs] = await Promise.all([
    apiFetch<Paginated<MeterRow>>('/meters?status=active&pageSize=100').catch(() => null),
    apiFetch<{ data: PeriodOption[] }>('/billing-periods?status=open&pageSize=100').catch(() => null),
    apiFetch<TariffOption[]>('/tariffs').catch(() => []),
  ])

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-semibold tracking-tight text-slate-900">{t('newInvoice')}</h2>
        <p className="mt-1 text-sm text-slate-500">{t('createHint')}</p>
      </div>
      <InvoiceForm
        locale={locale}
        meters={meters?.data ?? []}
        periods={periods?.data ?? []}
        tariffs={tariffs}
      />
    </div>
  )
}
