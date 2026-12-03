import { getTranslations } from 'next-intl/server'
import { apiFetch } from '@/lib/api'
import { getCurrentUser } from '@/lib/current-user'
import type { CategoryRow, Paginated } from '@/lib/types'
import { Link } from '@/i18n/navigation'
import { LeafletMap, type MapMarker } from './leaflet-map'

interface MapMarkerRow extends MapMarker {
  place: {
    id: string
    code: string
    nameFr: string
    nameAr: string | null
    category: { id: string; code: string; labelFr: string; labelAr: string | null } | null
  } | null
}

export default async function MapPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>
  searchParams: Promise<{ q?: string; status?: string; categoryId?: string }>
}) {
  const { locale } = await params
  const filters = await searchParams
  const t = await getTranslations('map')
  const tInv = await getTranslations('inventory')
  const user = await getCurrentUser()
  const canUpdate = user?.permissions.includes('map.update') ?? false

  const status = ['active', 'stopped', 'cancelled'].includes(filters.status ?? '')
    ? filters.status
    : undefined

  const [categories] = await Promise.all([
    apiFetch<CategoryRow[]>('/categories').catch(() => []),
  ])

  const meterQuery = new URLSearchParams({ pageSize: '200' })
  if (filters.q?.trim()) {
    meterQuery.set('q', filters.q.trim())
  }
  if (status) meterQuery.set('status', status)
  if (filters.categoryId) {
    meterQuery.set('categoryId', filters.categoryId)
  }

  const [response] = await Promise.all([
    apiFetch<Paginated<MapMarkerRow>>(`/map/meters?${meterQuery}`).catch(() => null),
  ])
  const markers = response?.data ?? []

  const categoryName = (categoryId: string | null | undefined) => {
    if (!categoryId) return '—'
    const category = categories.find((c) => c.id === categoryId)
    return category ? (locale === 'ar' ? category.labelAr : category.labelFr) : '—'
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-900">{t('title')}</h2>
          <p className="mt-1 text-sm text-slate-500">{t('subtitle', { count: markers.length })}</p>
        </div>
      </div>

      <form
        action={`/${locale}/map`}
        method="get"
        className="card grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <label className="label sm:col-span-2 lg:col-span-1">
          {tInv('search')}
          <input
            name="q"
            maxLength={120}
            defaultValue={filters.q ?? ''}
            placeholder={tInv('searchHint')}
            className="input mt-1"
          />
        </label>
        <label className="label">
          {tInv('category')}
          <select name="categoryId" defaultValue={filters.categoryId ?? ''} className="input mt-1">
            <option value="">{tInv('allCategories')}</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {locale === 'ar' ? category.labelAr : category.labelFr}
              </option>
            ))}
          </select>
        </label>
        <label className="label">
          {tInv('status')}
          <select name="status" defaultValue={status ?? ''} className="input mt-1">
            <option value="">{tInv('allStatuses')}</option>
            <option value="active">{tInv('status_active')}</option>
            <option value="stopped">{tInv('status_stopped')}</option>
            <option value="cancelled">{tInv('status_cancelled')}</option>
          </select>
        </label>
        <div className="flex items-end gap-2">
          <button className="btn-primary" type="submit">
            {tInv('filter')}
          </button>
          <Link className="btn-ghost" href={`/${locale}/map`}>
            {tInv('resetFilters')}
          </Link>
        </div>
      </form>

      <div className="card p-5">
        <LeafletMap markers={markers} />
        <div className="mt-3 flex flex-wrap gap-3 text-xs text-slate-500">
          <span className="inline-flex items-center gap-2">
            <span className="h-3 w-3 rounded-full" style={{ backgroundColor: '#10b981' }} />
            {tInv('status_active')}
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="h-3 w-3 rounded-full" style={{ backgroundColor: '#f59e0b' }} />
            {tInv('status_stopped')}
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="h-3 w-3 rounded-full" style={{ backgroundColor: '#6b7280' }} />
            {tInv('status_cancelled')}
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="h-3 w-3 rounded-full" style={{ backgroundColor: '#0ea5e9' }} />
            {t('unverified')}
          </span>
        </div>
      </div>

      {!response ? (
        <div className="card py-12 text-center text-sm text-slate-500">{t('unavailable')}</div>
      ) : markers.length === 0 ? (
        <div className="card flex flex-col items-center gap-3 py-16 text-center">
          <p className="text-sm text-slate-500">{t('empty')}</p>
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  <th className="th">{tInv('meterCode')}</th>
                  <th className="th">{tInv('place')}</th>
                  <th className="th">{tInv('category')}</th>
                  <th className="th text-end">{tInv('latitude')}</th>
                  <th className="th text-end">{tInv('longitude')}</th>
                  <th className="th">{tInv('status')}</th>
                </tr>
              </thead>
              <tbody>
                {markers.map((marker) => (
                  <tr key={marker.id} className="hover:bg-slate-50/60">
                    <td className="td font-medium text-slate-900">{marker.code}</td>
                    <td className="td text-slate-600">
                      {marker.place ? (locale === 'ar' && marker.place.nameAr ? marker.place.nameAr : marker.place.nameFr) : '—'}
                    </td>
                    <td className="td text-slate-600 text-xs">{categoryName(marker.place?.category?.id)}</td>
                    <td className="td text-slate-600 text-end">{marker.latitude ?? '—'}</td>
                    <td className="td text-slate-600 text-end">{marker.longitude ?? '—'}</td>
                    <td className="td">
                      <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${marker.status === 'active' ? 'bg-emerald-50 text-emerald-700' : marker.status === 'stopped' ? 'bg-amber-50 text-amber-700' : 'bg-slate-100 text-slate-500'}`}>
                        {tInv(`status_${marker.status}`) ?? marker.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
