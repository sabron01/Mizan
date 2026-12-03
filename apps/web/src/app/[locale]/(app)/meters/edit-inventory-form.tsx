'use client'

import { useActionState, useEffect, useState } from 'react'
import { useTranslations } from 'next-intl'
import type { CategoryRow, MeterRow, PlaceRow } from '@/lib/types'
import { updateMeterAction, updatePlaceAction } from './actions'

export function EditInventoryForm({
  locale,
  type,
  item,
  categories,
  places,
}: {
  locale: string
  type: 'place' | 'meter'
  item: PlaceRow | MeterRow
  categories: CategoryRow[]
  places: PlaceRow[]
}) {
  const t = useTranslations('inventory')
  const common = useTranslations('common')
  const [open, setOpen] = useState(false)
  const action =
    type === 'place'
      ? updatePlaceAction.bind(null, locale, item.id)
      : updateMeterAction.bind(null, locale, item.id, (item as MeterRow).version)
  const [state, formAction, pending] = useActionState(
    action,
    {} as { ok?: boolean; error?: string },
  )
  const place = type === 'place' ? (item as PlaceRow) : undefined
  const meter = type === 'meter' ? (item as MeterRow) : undefined

  useEffect(() => {
    if (state?.ok) setOpen(false)
  }, [state])

  return (
    <>
      <button type="button" className="btn-ghost px-3 py-1.5 text-xs" onClick={() => setOpen(true)}>
        {t('edit')}
      </button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/40 p-4">
          <div role="dialog" aria-modal="true" className="card my-auto w-full max-w-2xl p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">
                {type === 'place' ? t('editPlace') : t('editMeter')}
              </h2>
              <button type="button" className="btn-ghost py-1.5" onClick={() => setOpen(false)}>
                {common('close')}
              </button>
            </div>
            {state?.ok && (
              <p className="mb-3 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
                {t('updated')}
              </p>
            )}
            {state?.error && (
              <p className="mb-3 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
                {state.error === 'VERSION_CONFLICT'
                  ? t('versionConflict')
                  : state.error === 'ASSIGNMENT_REASON_REQUIRED'
                    ? t('assignmentReasonRequired')
                    : t('saveError')}
              </p>
            )}
            <form action={formAction} className="grid gap-3 sm:grid-cols-2">
              <label className="label">
                {type === 'place' ? t('placeCode') : t('meterCode')}
                <input name="code" required defaultValue={item.code} className="input mt-1" />
              </label>
              {place && (
                <>
                  <label className="label">
                    {t('nameFr')}
                    <input
                      name="nameFr"
                      required
                      defaultValue={place.nameFr}
                      className="input mt-1"
                    />
                  </label>
                  <label className="label">
                    {t('nameAr')}
                    <input
                      name="nameAr"
                      dir="rtl"
                      defaultValue={place.nameAr ?? ''}
                      className="input mt-1"
                    />
                  </label>
                  <label className="label">
                    {t('category')}
                    <select
                      name="categoryId"
                      required
                      defaultValue={place.category.id}
                      className="input mt-1"
                    >
                      {categories.map((category) => (
                        <option key={category.id} value={category.id}>
                          {locale === 'ar' ? category.labelAr : category.labelFr}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="label">
                    {t('district')}
                    <input
                      name="district"
                      defaultValue={place.district ?? ''}
                      className="input mt-1"
                    />
                  </label>
                  <label className="label">
                    {t('administration')}
                    <input
                      name="administration"
                      defaultValue={place.administration ?? ''}
                      className="input mt-1"
                    />
                  </label>
                  <label className="label">
                    {t('addressFr')}
                    <input
                      name="addressFr"
                      defaultValue={place.addressFr ?? ''}
                      className="input mt-1"
                    />
                  </label>
                  <label className="label">
                    {t('addressAr')}
                    <input
                      name="addressAr"
                      dir="rtl"
                      defaultValue={place.addressAr ?? ''}
                      className="input mt-1"
                    />
                  </label>
                  <label className="label sm:col-span-2">
                    {t('notes')}
                    <textarea
                      name="notes"
                      rows={2}
                      defaultValue={place.notes ?? ''}
                      className="input mt-1"
                    />
                  </label>
                </>
              )}
              {meter && (
                <>
                  <label className="label">
                    {t('sonede')}
                    <input
                      name="sonedeNumber"
                      defaultValue={meter.sonedeNumber ?? ''}
                      className="input mt-1"
                    />
                  </label>
                  <label className="label">
                    {t('place')}
                    <select
                      name="placeId"
                      required
                      defaultValue={meter.place.id}
                      className="input mt-1"
                    >
                      {places.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.code} — {locale === 'ar' ? p.nameAr || p.nameFr : p.nameFr}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="label">
                    {t('installedAt')}
                    <input
                      name="installedAt"
                      type="date"
                      defaultValue={meter.installedAt?.slice(0, 10) ?? ''}
                      className="input mt-1"
                    />
                  </label>
                  <label className="label">
                    {t('latitude')}
                    <input
                      name="latitude"
                      type="number"
                      step="any"
                      min="-90"
                      max="90"
                      defaultValue={meter.latitude ?? ''}
                      className="input mt-1"
                    />
                  </label>
                  <label className="label">
                    {t('longitude')}
                    <input
                      name="longitude"
                      type="number"
                      step="any"
                      min="-180"
                      max="180"
                      defaultValue={meter.longitude ?? ''}
                      className="input mt-1"
                    />
                  </label>
                  <label className="label sm:col-span-2">
                    {t('notes')}
                    <textarea
                      name="notes"
                      rows={2}
                      defaultValue={meter.notes ?? ''}
                      className="input mt-1"
                    />
                  </label>
                  <label className="label sm:col-span-2">
                    {t('assignmentReason')}
                    <input name="assignmentReason" maxLength={500} className="input mt-1" />
                    <span className="mt-1 block text-xs font-normal text-slate-500">
                      {t('assignmentReasonHint')}
                    </span>
                  </label>
                </>
              )}
              <div className="flex gap-2 sm:col-span-2">
                <button type="submit" disabled={pending} className="btn-primary">
                  {pending ? t('saving') : common('save')}
                </button>
                <button type="button" className="btn-ghost" onClick={() => setOpen(false)}>
                  {common('cancel')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}
