'use client'

import { useActionState, useState } from 'react'
import { useTranslations } from 'next-intl'
import type { CategoryRow } from '@/lib/types'
import { deleteTariffAction, updateTariffAction } from './actions'
import { TariffFields } from './tariff-fields'

interface Props {
  locale: string
  categories: CategoryRow[]
  exercises: Array<{ id: string; year: number; label: string }>
  tariff: {
    id: string
    categoryId: string
    exerciseId: string
    pricePerM3: string
    sanitationRate: string
    fixedFee: string
    validFrom: string
    validTo: string | null
  }
}

const toDate = (value: string | null) => (value ? value.slice(0, 10) : '')

export function TariffRowActions({ locale, categories, exercises, tariff }: Props) {
  const t = useTranslations('tariffs')
  const common = useTranslations('common')
  const [editing, setEditing] = useState(false)

  const update = updateTariffAction.bind(null, locale, tariff.id)
  const [updateState, updateAction, updatePending] = useActionState(
    update,
    {} as { ok?: boolean; error?: string },
  )

  const remove = deleteTariffAction.bind(null, locale, tariff.id)
  const [removeState, removeAction, removePending] = useActionState(
    remove,
    {} as { ok?: boolean; error?: string },
  )

  if (editing) {
    return (
      <div className="w-full space-y-3">
        {updateState?.ok && (
          <p className="rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
            {t('saved')}
          </p>
        )}
        {updateState?.error && (
          <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {updateState.error === 'TARIFF_EXISTS' ? t('duplicate') : t('saveError')}
          </p>
        )}
        <form action={updateAction} className="grid gap-3 sm:grid-cols-3">
          <TariffFields
            locale={locale}
            categories={categories}
            exercises={exercises}
            defaults={{
              categoryId: tariff.categoryId,
              exerciseId: tariff.exerciseId,
              pricePerM3: tariff.pricePerM3,
              sanitationRate: tariff.sanitationRate,
              fixedFee: tariff.fixedFee,
              validFrom: toDate(tariff.validFrom),
              validTo: toDate(tariff.validTo),
            }}
          />
          <div className="flex items-end gap-2 sm:col-span-3">
            <button disabled={updatePending} className="btn-primary px-3 py-1.5 text-xs" type="submit">
              {updatePending ? t('saving') : common('save')}
            </button>
            <button type="button" onClick={() => setEditing(false)} className="btn-ghost px-3 py-1.5 text-xs">
              {common('cancel')}
            </button>
          </div>
        </form>
      </div>
    )
  }

  return (
    <div className="flex items-center gap-2">
      <button type="button" onClick={() => setEditing(true)} className="btn-ghost px-3 py-1.5 text-xs">
        {t('edit')}
      </button>
      <form action={removeAction}>
        <button type="submit" disabled={removePending} className="btn-ghost px-3 py-1.5 text-xs text-rose-600">
          {removePending ? '…' : t('delete')}
        </button>
      </form>
      {removeState?.error && <span className="text-xs text-rose-600">{removeState.error}</span>}
    </div>
  )
}
