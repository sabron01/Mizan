import { notFound } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import { formatAmount, formatDate, formatQuantity, type Locale } from '@mizan/shared'
import { apiFetch } from '@/lib/api'
import { PrintButton } from './print-button'

export const dynamic = 'force-dynamic'

interface MeterSheet {
  id: string
  code: string
  sonedeNumber: string | null
  status: 'active' | 'stopped' | 'cancelled'
  installedAt: string | null
  cancelledAt: string | null
  latitude: string | null
  longitude: string | null
  locationVerified: boolean
  notes: string | null
  createdAt: string
  updatedAt: string
  place: {
    code: string
    nameFr: string
    nameAr: string | null
    addressFr: string | null
    addressAr: string | null
    administration: string | null
    district: string | null
    category: { labelFr: string; labelAr: string }
  }
  statusHistory: {
    id: string
    oldStatus: string | null
    newStatus: string
    reason: string | null
    changedAt: string
    changedByName: string | null
  }[]
  assignmentHistory: {
    id: string
    fromPlace: { code: string; nameFr: string; nameAr: string | null } | null
    toPlace: { code: string; nameFr: string; nameAr: string | null }
    reason: string
    changedAt: string
    changedByName: string | null
  }[]
  totals: {
    readingCount: number
    readingQuantityM3: number
    invoiceCount: number
    billedQuantityM3: number
    billedAmount: number
    paidAmount: number
  }
}

export default async function MeterPrintSheet({
  params,
}: {
  params: Promise<{ locale: string; id: string }>
}) {
  const { locale, id } = await params
  const l = locale as Locale
  const t = await getTranslations('inventory')
  const meter = await apiFetch<MeterSheet>(`/meters/${id}`).catch(() => null)
  if (!meter) notFound()

  return (
    <main className="mx-auto max-w-5xl space-y-6 bg-white p-6 text-slate-900 sm:p-10 print:max-w-none print:p-0">
      <div className="flex items-start justify-between border-b-2 border-slate-900 pb-5">
        <div>
          <p className="text-sm font-semibold">{t('organization')}</p>
          <p className="mt-1 text-xs text-slate-500">{t('sheetSubtitle')}</p>
        </div>
        <PrintButton />
      </div>

      <div className="text-center">
        <h1 className="text-2xl font-bold">{t('sheetTitle')}</h1>
        <p className="mt-1 text-sm text-slate-500">
          {t('meterCode')}: {meter.code}
        </p>
      </div>

      <section className="grid gap-5 md:grid-cols-2">
        <article className="rounded-xl border border-slate-200 p-5" dir="ltr">
          <h2 className="mb-4 border-b border-slate-200 pb-2 text-lg font-semibold">
            {t('french')}
          </h2>
          <dl className="grid grid-cols-[minmax(7rem,auto)_1fr] gap-x-4 gap-y-3 text-sm">
            <dt className="text-slate-500">{t('place')}</dt>
            <dd className="font-medium">{meter.place.nameFr}</dd>
            <dt className="text-slate-500">{t('addressFr')}</dt>
            <dd>{meter.place.addressFr || '—'}</dd>
            <dt className="text-slate-500">{t('category')}</dt>
            <dd>{meter.place.category.labelFr}</dd>
            <dt className="text-slate-500">{t('district')}</dt>
            <dd>{meter.place.district || '—'}</dd>
          </dl>
        </article>
        <article className="rounded-xl border border-slate-200 p-5" dir="rtl">
          <h2 className="mb-4 border-b border-slate-200 pb-2 text-lg font-semibold">
            {t('arabic')}
          </h2>
          <dl className="grid grid-cols-[minmax(7rem,auto)_1fr] gap-x-4 gap-y-3 text-sm">
            <dt className="text-slate-500">{t('place')}</dt>
            <dd className="font-medium">{meter.place.nameAr || '—'}</dd>
            <dt className="text-slate-500">{t('addressAr')}</dt>
            <dd>{meter.place.addressAr || '—'}</dd>
            <dt className="text-slate-500">{t('category')}</dt>
            <dd>{meter.place.category.labelAr}</dd>
            <dt className="text-slate-500">{t('district')}</dt>
            <dd>{meter.place.district || '—'}</dd>
          </dl>
        </article>
      </section>

      <section className="rounded-xl border border-slate-200 p-5">
        <h2 className="mb-4 text-lg font-semibold">{t('meterIdentity')}</h2>
        <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <dt className="text-slate-500">{t('meterCode')}</dt>
            <dd className="mt-1 font-medium">{meter.code}</dd>
          </div>
          <div>
            <dt className="text-slate-500">{t('sonede')}</dt>
            <dd className="mt-1">{meter.sonedeNumber || '—'}</dd>
          </div>
          <div>
            <dt className="text-slate-500">{t('status')}</dt>
            <dd className="mt-1">{t(`status_${meter.status}`)}</dd>
          </div>
          <div>
            <dt className="text-slate-500">{t('installedAt')}</dt>
            <dd className="mt-1">{formatDate(meter.installedAt, l)}</dd>
          </div>
          <div>
            <dt className="text-slate-500">{t('cancelledAt')}</dt>
            <dd className="mt-1">{formatDate(meter.cancelledAt, l)}</dd>
          </div>
          <div>
            <dt className="text-slate-500">{t('location')}</dt>
            <dd className="mt-1">
              {meter.latitude && meter.longitude ? `${meter.latitude}, ${meter.longitude}` : '—'}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">{t('locationVerified')}</dt>
            <dd className="mt-1">{meter.locationVerified ? t('yes') : t('no')}</dd>
          </div>
          <div>
            <dt className="text-slate-500">{t('placeCode')}</dt>
            <dd className="mt-1">{meter.place.code}</dd>
          </div>
          <div>
            <dt className="text-slate-500">{t('administration')}</dt>
            <dd className="mt-1">{meter.place.administration || '—'}</dd>
          </div>
          <div className="sm:col-span-2 lg:col-span-3">
            <dt className="text-slate-500">{t('notes')}</dt>
            <dd className="mt-1 whitespace-pre-wrap">{meter.notes || '—'}</dd>
          </div>
        </dl>
      </section>

      <section>
        <h2 className="mb-3 text-lg font-semibold">{t('totals')}</h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
          <Total label={t('readingCount')} value={meter.totals.readingCount.toLocaleString(l)} />
          <Total
            label={t('readingQuantity')}
            value={formatQuantity(meter.totals.readingQuantityM3, l)}
          />
          <Total label={t('invoiceCount')} value={meter.totals.invoiceCount.toLocaleString(l)} />
          <Total
            label={t('billedQuantity')}
            value={formatQuantity(meter.totals.billedQuantityM3, l)}
          />
          <Total label={t('billedAmount')} value={formatAmount(meter.totals.billedAmount, l)} />
          <Total label={t('paidAmount')} value={formatAmount(meter.totals.paidAmount, l)} />
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-lg font-semibold">{t('statusHistory')}</h2>
        {meter.statusHistory.length === 0 ? (
          <p className="text-sm text-slate-500">{t('historyEmpty')}</p>
        ) : (
          <div className="overflow-hidden rounded-xl border border-slate-200">
            <table className="w-full text-sm">
              <thead>
                <tr>
                  <th className="th">{t('date')}</th>
                  <th className="th">{t('previousStatus')}</th>
                  <th className="th">{t('status')}</th>
                  <th className="th">{t('reason')}</th>
                  <th className="th">{t('agent')}</th>
                </tr>
              </thead>
              <tbody>
                {meter.statusHistory.map((entry) => (
                  <tr key={entry.id}>
                    <td className="td">{formatDate(entry.changedAt, l)}</td>
                    <td className="td">{entry.oldStatus ? t(`status_${entry.oldStatus}`) : '—'}</td>
                    <td className="td">{t(`status_${entry.newStatus}`)}</td>
                    <td className="td">{entry.reason || '—'}</td>
                    <td className="td">{entry.changedByName || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      <section>
        <h2 className="mb-3 text-lg font-semibold">{t('assignmentHistory')}</h2>
        {meter.assignmentHistory.length === 0 ? (
          <p className="text-sm text-slate-500">{t('historyEmpty')}</p>
        ) : (
          <div className="overflow-hidden rounded-xl border border-slate-200">
            <table className="w-full text-sm">
              <thead>
                <tr>
                  <th className="th">{t('date')}</th>
                  <th className="th">{t('fromPlace')}</th>
                  <th className="th">{t('toPlace')}</th>
                  <th className="th">{t('reason')}</th>
                  <th className="th">{t('agent')}</th>
                </tr>
              </thead>
              <tbody>
                {meter.assignmentHistory.map((entry) => (
                  <tr key={entry.id}>
                    <td className="td">{formatDate(entry.changedAt, l)}</td>
                    <td className="td">
                      {entry.fromPlace
                        ? `${entry.fromPlace.code} — ${l === 'ar' ? entry.fromPlace.nameAr || entry.fromPlace.nameFr : entry.fromPlace.nameFr}`
                        : '—'}
                    </td>
                    <td className="td">
                      {entry.toPlace.code} —{' '}
                      {l === 'ar'
                        ? entry.toPlace.nameAr || entry.toPlace.nameFr
                        : entry.toPlace.nameFr}
                    </td>
                    <td className="td">{entry.reason}</td>
                    <td className="td">{entry.changedByName || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      <footer className="border-t border-slate-200 pt-3 text-xs text-slate-500">
        {t('sheetGenerated')}: {formatDate(meter.updatedAt, l)}
      </footer>
    </main>
  )
}

function Total({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-slate-200 p-4">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="mt-1 text-lg font-semibold">{value}</p>
    </div>
  )
}
