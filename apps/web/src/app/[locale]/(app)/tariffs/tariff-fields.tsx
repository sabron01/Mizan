'use client'

import { useTranslations } from 'next-intl'
import type { CategoryRow } from '@/lib/types'

export interface TariffDefaults {
  categoryId?: string
  exerciseId?: string
  pricePerM3?: string | number
  sanitationRate?: string | number
  fixedFee?: string | number
  validFrom?: string
  validTo?: string
}

interface Props {
  locale: string
  categories: CategoryRow[]
  exercises: Array<{ id: string; year: number; label: string }>
  defaults?: TariffDefaults
}

export function TariffFields({ locale, categories, exercises, defaults }: Props) {
  const t = useTranslations('tariffs')
  const today = new Date().toISOString().slice(0, 10)
  return (
    <>
      <label className="label">
        {t('category')}
        <select name="categoryId" required defaultValue={defaults?.categoryId ?? ''} className="input mt-1">
          <option value="">{t('choose')}</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {locale === 'ar' ? category.labelAr : category.labelFr}
            </option>
          ))}
        </select>
      </label>
      <label className="label">
        {t('exercise')}
        <select name="exerciseId" required defaultValue={defaults?.exerciseId ?? ''} className="input mt-1">
          <option value="">{t('choose')}</option>
          {exercises.map((exercise) => (
            <option key={exercise.id} value={exercise.id}>
              {exercise.year} — {exercise.label}
            </option>
          ))}
        </select>
      </label>
      <label className="label">
        {t('pricePerM3')}
        <input
          name="pricePerM3"
          type="number"
          step="0.001"
          min="0"
          required
          defaultValue={defaults?.pricePerM3 ?? ''}
          className="input mt-1"
        />
      </label>
      <label className="label">
        {t('sanitationRate')}
        <input
          name="sanitationRate"
          type="number"
          step="0.0001"
          min="0"
          required
          defaultValue={defaults?.sanitationRate ?? ''}
          className="input mt-1"
        />
      </label>
      <label className="label">
        {t('fixedFee')}
        <input
          name="fixedFee"
          type="number"
          step="0.001"
          min="0"
          defaultValue={defaults?.fixedFee ?? '0'}
          className="input mt-1"
        />
      </label>
      <label className="label">
        {t('validFrom')}
        <input
          name="validFrom"
          type="date"
          required
          defaultValue={defaults?.validFrom ?? today}
          className="input mt-1"
        />
      </label>
      <label className="label">
        {t('validTo')}
        <input name="validTo" type="date" defaultValue={defaults?.validTo ?? ''} className="input mt-1" />
      </label>
    </>
  )
}
