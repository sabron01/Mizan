import { getTranslations } from 'next-intl/server'
import { apiFetch } from '@/lib/api'
import { getCurrentUser } from '@/lib/current-user'
import type { CategoryRow, MeterRow, Paginated, PlaceRow } from '@/lib/types'
import { Icon } from '@/components/icons'
import { CreateInventoryForm } from './create-inventory-form'
import { MeterStatusAction } from './meter-status-action'
import { EditInventoryForm } from './edit-inventory-form'
import Link from 'next/link'

export default async function MetersPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>
  searchParams: Promise<{ q?: string; status?: string; categoryId?: string }>
}) {
  const { locale } = await params
  const filters = await searchParams
  const t = await getTranslations('inventory')
  const [categories, me] = await Promise.all([
    apiFetch<CategoryRow[]>('/categories').catch(() => []),
    getCurrentUser(),
  ])
  const status = ['active', 'stopped', 'cancelled'].includes(filters.status ?? '')
    ? filters.status
    : undefined
  const categoryId = categories.some((category) => category.id === filters.categoryId)
    ? filters.categoryId
    : undefined
  const meterQuery = new URLSearchParams({ pageSize: '100' })
  const placeQuery = new URLSearchParams({ pageSize: '100' })
  if (filters.q?.trim()) {
    meterQuery.set('q', filters.q.trim())
    placeQuery.set('q', filters.q.trim())
  }
  if (status) meterQuery.set('status', status)
  if (categoryId) {
    meterQuery.set('categoryId', categoryId)
    placeQuery.set('categoryId', categoryId)
  }
  const [meters, places] = await Promise.all([
    apiFetch<Paginated<MeterRow>>(`/meters?${meterQuery}`).catch(() => null),
    apiFetch<Paginated<PlaceRow>>(`/places?${placeQuery}`).catch(() => null),
  ])
  const canCreateMeter = me?.permissions.includes('meters.create') ?? false
  const canCreatePlace = me?.permissions.includes('places.create') ?? false
  const canUpdateMeter = me?.permissions.includes('meters.update') ?? false
  const canUpdatePlace = me?.permissions.includes('places.update') ?? false
  const canReadMeter = me?.permissions.includes('meters.read') ?? false
  const rows = meters?.data ?? []

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-900">{t('title')}</h2>
          <p className="mt-1 text-sm text-slate-500">
            {t('subtitle', { meters: meters?.meta.total ?? 0, places: places?.meta.total ?? 0 })}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {canCreatePlace && (
            <CreateInventoryForm locale={locale} type="place" categories={categories} places={[]} />
          )}
          {canCreateMeter && (
            <CreateInventoryForm
              locale={locale}
              type="meter"
              categories={categories}
              places={places?.data ?? []}
            />
          )}
        </div>
      </div>

      <form
        action={`/${locale}/meters`}
        method="get"
        className="card grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <label className="label sm:col-span-2 lg:col-span-1">
          {t('search')}
          <input
            name="q"
            maxLength={120}
            defaultValue={filters.q ?? ''}
            placeholder={t('searchHint')}
            className="input mt-1"
          />
        </label>
        <label className="label">
          {t('category')}
          <select name="categoryId" defaultValue={categoryId ?? ''} className="input mt-1">
            <option value="">{t('allCategories')}</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {locale === 'ar' ? category.labelAr : category.labelFr}
              </option>
            ))}
          </select>
        </label>
        <label className="label">
          {t('status')}
          <select name="status" defaultValue={status ?? ''} className="input mt-1">
            <option value="">{t('allStatuses')}</option>
            <option value="active">{t('status_active')}</option>
            <option value="stopped">{t('status_stopped')}</option>
            <option value="cancelled">{t('status_cancelled')}</option>
          </select>
        </label>
        <div className="flex items-end gap-2">
          <button className="btn-primary" type="submit">
            {t('filter')}
          </button>
          <Link className="btn-ghost" href={`/${locale}/meters`}>
            {t('resetFilters')}
          </Link>
        </div>
      </form>

      {!meters ? (
        <div className="card py-12 text-center text-sm text-slate-500">{t('unavailable')}</div>
      ) : rows.length === 0 ? (
        <div className="card flex flex-col items-center gap-3 py-16 text-center">
          <Icon name="meter" className="h-8 w-8 text-slate-300" />
          <p className="text-sm text-slate-500">{t('empty')}</p>
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  <th className="th">{t('meterCode')}</th>
                  <th className="th">{t('sonede')}</th>
                  <th className="th">{t('place')}</th>
                  <th className="th">{t('category')}</th>
                  <th className="th">{t('district')}</th>
                  <th className="th">{t('status')}</th>
                  {canReadMeter && <th className="th">{t('actions')}</th>}
                </tr>
              </thead>
              <tbody>
                {rows.map((meter) => (
                  <tr key={meter.id} className="hover:bg-slate-50/60">
                    <td className="td font-medium text-slate-900">{meter.code}</td>
                    <td className="td text-slate-600">{meter.sonedeNumber || '—'}</td>
                    <td className="td">
                      <div className="font-medium text-slate-800">
                        {locale === 'ar'
                          ? meter.place.nameAr || meter.place.nameFr
                          : meter.place.nameFr}
                      </div>
                      <div className="text-xs text-slate-400">{meter.place.code}</div>
                    </td>
                    <td className="td text-slate-600">
                      {locale === 'ar'
                        ? meter.place.category.labelAr
                        : meter.place.category.labelFr}
                    </td>
                    <td className="td text-slate-600">{meter.place.district || '—'}</td>
                    <td className="td">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${meter.status === 'active' ? 'bg-emerald-50 text-emerald-700' : meter.status === 'stopped' ? 'bg-amber-50 text-amber-700' : 'bg-slate-100 text-slate-500'}`}
                      >
                        {t(`status_${meter.status}`)}
                      </span>
                    </td>
                    {canReadMeter && (
                      <td className="td">
                        <div className="flex flex-wrap gap-2">
                          {canUpdateMeter && <MeterStatusAction locale={locale} meter={meter} />}
                          {canUpdateMeter && (
                            <EditInventoryForm
                              locale={locale}
                              type="meter"
                              item={meter}
                              categories={categories}
                              places={places?.data ?? []}
                            />
                          )}
                          <Link
                            className="btn-ghost px-3 py-1.5 text-xs"
                            href={`/${locale}/meters/${meter.id}/print`}
                            target="_blank"
                          >
                            {t('printSheet')}
                          </Link>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <section className="space-y-3">
        <div>
          <h3 className="text-base font-semibold text-slate-900">{t('placesTitle')}</h3>
          <p className="mt-1 text-sm text-slate-500">{t('placesSubtitle')}</p>
        </div>
        {!places ? (
          <div className="card py-8 text-center text-sm text-slate-500">{t('unavailable')}</div>
        ) : places.data.length === 0 ? (
          <div className="card py-8 text-center text-sm text-slate-500">{t('placesEmpty')}</div>
        ) : (
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr>
                    <th className="th">{t('placeCode')}</th>
                    <th className="th">{t('place')}</th>
                    <th className="th">{t('category')}</th>
                    <th className="th">{t('district')}</th>
                    <th className="th text-end">{t('meterCount')}</th>
                    {canUpdatePlace && <th className="th">{t('actions')}</th>}
                  </tr>
                </thead>
                <tbody>
                  {places.data.map((place) => (
                    <tr key={place.id} className="hover:bg-slate-50/60">
                      <td className="td font-medium text-slate-900">{place.code}</td>
                      <td className="td text-slate-700">
                        {locale === 'ar' ? place.nameAr || place.nameFr : place.nameFr}
                      </td>
                      <td className="td text-slate-600">
                        {locale === 'ar' ? place.category.labelAr : place.category.labelFr}
                      </td>
                      <td className="td text-slate-600">{place.district || '—'}</td>
                      <td className="td text-end text-slate-600">{place._count.meters}</td>
                      {canUpdatePlace && (
                        <td className="td">
                          <EditInventoryForm
                            locale={locale}
                            type="place"
                            item={place}
                            categories={categories}
                            places={[]}
                          />
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>
    </div>
  )
}
