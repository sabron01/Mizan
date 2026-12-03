import { getTranslations } from 'next-intl/server'
import { apiFetch } from '@/lib/api'
import { getCurrentUser } from '@/lib/current-user'
import { formatDate } from '@mizan/shared'
import { TrashActions } from './trash-actions'

interface TrashData {
  counts: { meters: number; places: number; readings: number; invoices: number; total: number }
  meters: Array<{
    id: string
    code: string
    sonedeNumber: string | null
    deletedAt: string
    place: { code: string; nameFr: string; nameAr: string | null }
  }>
  places: Array<{
    id: string
    code: string
    nameFr: string
    nameAr: string | null
    deletedAt: string
  }>
  readings: Array<{
    id: string
    readingDate: string
    quantity: string | null
    deletedAt: string
    meter: { code: string }
  }>
  invoices: Array<{
    id: string
    number: string
    invoiceDate: string
    totalAmount: string
    deletedAt: string
    meter: { code: string }
  }>
}

export default async function TrashPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  const l = locale as 'fr' | 'ar'
  const t = await getTranslations('trash')
  const user = await getCurrentUser()
  const canManage = user?.permissions.includes('trash.manage') ?? false

  const data = await apiFetch<TrashData>('/trash').catch(() => null)

  const sections = data
    ? [
        {
          key: 'meters' as const,
          count: data.counts.meters,
          rows: data.meters.map((row) => ({
            id: row.id,
            label: row.code,
            detail: `${row.place.code} — ${locale === 'ar' ? row.place.nameAr || row.place.nameFr : row.place.nameFr}`,
            deletedAt: row.deletedAt,
          })),
        },
        {
          key: 'places' as const,
          count: data.counts.places,
          rows: data.places.map((row) => ({
            id: row.id,
            label: row.code,
            detail: locale === 'ar' ? row.nameAr || row.nameFr : row.nameFr,
            deletedAt: row.deletedAt,
          })),
        },
        {
          key: 'readings' as const,
          count: data.counts.readings,
          rows: data.readings.map((row) => ({
            id: row.id,
            label: row.meter.code,
            detail: `${formatDate(row.readingDate, l)} — ${row.quantity ?? '—'} m³`,
            deletedAt: row.deletedAt,
          })),
        },
        {
          key: 'invoices' as const,
          count: data.counts.invoices,
          rows: data.invoices.map((row) => ({
            id: row.id,
            label: row.number,
            detail: `${row.meter.code} — ${row.totalAmount} DT`,
            deletedAt: row.deletedAt,
          })),
        },
      ]
    : []

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-semibold tracking-tight text-slate-900">{t('title')}</h2>
        <p className="mt-1 text-sm text-slate-500">
          {t('subtitle', { count: data?.counts.total ?? 0 })}
        </p>
      </div>

      {!data ? (
        <div className="card py-12 text-center text-sm text-slate-500">{t('unavailable')}</div>
      ) : data.counts.total === 0 ? (
        <div className="card flex flex-col items-center gap-3 py-16 text-center">
          <p className="text-sm text-slate-500">{t('empty')}</p>
        </div>
      ) : (
        sections
          .filter((section) => section.rows.length > 0)
          .map((section) => (
            <div key={section.key} className="card overflow-hidden">
              <div className="border-b border-slate-100 px-5 py-4">
                <h3 className="text-sm font-semibold text-slate-800">
                  {t(section.key)} · {section.count}
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr>
                      <th className="th">{t('item')}</th>
                      <th className="th">{t('detail')}</th>
                      <th className="th">{t('deletedAt')}</th>
                      {canManage && <th className="th">{t('actions')}</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {section.rows.map((row) => (
                      <tr key={row.id} className="hover:bg-slate-50/60">
                        <td className="td font-medium text-slate-900">{row.label}</td>
                        <td className="td text-slate-600">{row.detail}</td>
                        <td className="td text-slate-600 text-sm">{formatDate(row.deletedAt, l)}</td>
                        {canManage && (
                          <td className="td">
                            <TrashActions
                              locale={locale}
                              entity={section.key}
                              id={row.id}
                              canManage={canManage}
                            />
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))
      )}
    </div>
  )
}
