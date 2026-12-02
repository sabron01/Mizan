'use client'

import { useActionState, useEffect, useRef, useState } from 'react'
import { useTranslations } from 'next-intl'
import { Icon } from '@/components/icons'
import type { CategoryRow, PlaceRow } from '@/lib/types'
import { createMeterAction, createPlaceAction } from './actions'

export function CreateInventoryForm({
  locale,
  type,
  categories,
  places,
}: {
  locale: string
  type: 'place' | 'meter'
  categories: CategoryRow[]
  places: PlaceRow[]
}) {
  const t = useTranslations('inventory')
  const common = useTranslations('common')
  const [open, setOpen] = useState(false)
  const formRef = useRef<HTMLFormElement>(null)
  const action =
    type === 'place' ? createPlaceAction.bind(null, locale) : createMeterAction.bind(null, locale)
  const [state, formAction, pending] = useActionState(
    action,
    {} as { ok?: boolean; error?: string },
  )
  useEffect(() => {
    if (state?.ok) formRef.current?.reset()
  }, [state])
  const label = type === 'place' ? t('newPlace') : t('newMeter')

  if (!open)
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={type === 'meter' ? 'btn-primary' : 'btn-ghost'}
      >
        <Icon name="plus" className="h-4 w-4" />
        {label}
      </button>
    )
  return (
    <div className="card w-full p-5 sm:max-w-xl">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-800">{label}</h3>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="text-xs font-medium text-slate-500"
        >
          {common('cancel')}
        </button>
      </div>
      {state?.ok && (
        <p className="mb-3 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          {t('created')}
        </p>
      )}
      {state?.error && (
        <p className="mb-3 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
          {state.error === 'DUPLICATE' ? t('duplicate') : t('saveError')}
        </p>
      )}
      <form ref={formRef} action={formAction} className="grid gap-3 sm:grid-cols-2">
        <label className="label">
          {type === 'place' ? t('placeCode') : t('meterCode')}
          <input name="code" required className="input mt-1" />
        </label>
        {type === 'place' ? (
          <>
            <label className="label">
              {t('nameFr')}
              <input name="nameFr" required className="input mt-1" />
            </label>
            <label className="label">
              {t('nameAr')}
              <input name="nameAr" dir="rtl" className="input mt-1" />
            </label>
            <label className="label">
              {t('category')}
              <select name="categoryId" required className="input mt-1">
                <option value="">{t('choose')}</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {locale === 'ar' ? c.labelAr : c.labelFr}
                  </option>
                ))}
              </select>
            </label>
            <label className="label">
              {t('district')}
              <input name="district" className="input mt-1" />
            </label>
            <label className="label">
              {t('administration')}
              <input name="administration" className="input mt-1" />
            </label>
            <label className="label">
              {t('addressFr')}
              <input name="addressFr" className="input mt-1" />
            </label>
            <label className="label">
              {t('addressAr')}
              <input name="addressAr" dir="rtl" className="input mt-1" />
            </label>
            <label className="label sm:col-span-2">
              {t('notes')}
              <textarea name="notes" rows={2} className="input mt-1" />
            </label>
          </>
        ) : (
          <>
            <label className="label">
              {t('sonede')}
              <input name="sonedeNumber" className="input mt-1" />
            </label>
            <label className="label">
              {t('place')}
              <select name="placeId" required className="input mt-1">
                <option value="">{t('choose')}</option>
                {places.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.code} — {locale === 'ar' ? p.nameAr || p.nameFr : p.nameFr}
                  </option>
                ))}
              </select>
            </label>
            <label className="label">
              {t('installedAt')}
              <input name="installedAt" type="date" className="input mt-1" />
            </label>
            <label className="label">
              {t('latitude')}
              <input
                name="latitude"
                type="number"
                step="any"
                min="-90"
                max="90"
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
                className="input mt-1"
              />
            </label>
            <label className="label sm:col-span-2">
              {t('notes')}
              <textarea name="notes" rows={2} className="input mt-1" />
            </label>
          </>
        )}
        <div className="flex items-end gap-2 sm:col-span-2">
          <button disabled={pending} className="btn-primary" type="submit">
            {pending ? t('saving') : common('save')}
          </button>
          <button type="button" onClick={() => setOpen(false)} className="btn-ghost">
            {common('cancel')}
          </button>
        </div>
      </form>
    </div>
  )
}
