'use client'

import { useActionState, useMemo, useState } from 'react'
import { useTranslations } from 'next-intl'
import { formatAmount } from '@mizan/shared'
import type { MeterRow } from '@/lib/types'
import { createInvoiceAction } from './actions'

interface PeriodOption {
  id: string
  code: string
  labelFr: string
  labelAr: string | null
}

export function InvoiceForm({
  locale,
  meters,
  periods,
}: {
  locale: string
  meters: MeterRow[]
  periods: PeriodOption[]
}) {
  const t = useTranslations('invoices')
  const common = useTranslations('common')
  const action = createInvoiceAction.bind(null, locale)
  const [state, formAction, pending] = useActionState(action, {} as { error?: string })
  const [quantity, setQuantity] = useState('')
  const [unitPrice, setUnitPrice] = useState('')
  const [sanitationAmount, setSanitationAmount] = useState('0')
  const [fixedFee, setFixedFee] = useState('0')
  const total = useMemo(
    () =>
      (Number(quantity) || 0) * (Number(unitPrice) || 0) +
      (Number(sanitationAmount) || 0) +
      (Number(fixedFee) || 0),
    [quantity, unitPrice, sanitationAmount, fixedFee],
  )
  const errors: Record<string, string> = {
    PERIOD_CLOSED: 'periodClosed',
    INVALID_DUE_DATE: 'invalidDueDate',
    METER_NOT_FOUND: 'meterUnavailable',
    PERIOD_NOT_FOUND: 'periodUnavailable',
  }

  return (
    <form action={formAction} className="card grid gap-4 p-5 sm:grid-cols-2">
      {state?.error && (
        <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700 sm:col-span-2">
          {errors[state.error] ? t(errors[state.error]) : t('createError')}
        </p>
      )}
      <label className="label">
        {t('meter')}
        <select name="meterId" required defaultValue="" className="input mt-1">
          <option value="">{common('choose')}</option>
          {meters.map((meter) => (
            <option key={meter.id} value={meter.id}>
              {meter.code} — {locale === 'ar' ? meter.place.nameAr ?? meter.place.nameFr : meter.place.nameFr}
            </option>
          ))}
        </select>
      </label>
      <label className="label">
        {t('period')}
        <select name="periodId" required defaultValue="" className="input mt-1">
          <option value="">{common('choose')}</option>
          {periods.map((period) => (
            <option key={period.id} value={period.id}>
              {period.code} — {locale === 'ar' ? period.labelAr ?? period.labelFr : period.labelFr}
            </option>
          ))}
        </select>
      </label>
      <label className="label">
        {t('invoiceDate')}
        <input name="invoiceDate" type="date" required defaultValue={new Date().toISOString().slice(0, 10)} className="input mt-1" />
      </label>
      <label className="label">
        {t('dueDate')}
        <input name="dueDate" type="date" className="input mt-1" />
      </label>
      <label className="label">
        {t('quantity')}
        <input
          name="quantity"
          type="number"
          min="0"
          step="0.001"
          required
          value={quantity}
          onChange={(event) => setQuantity(event.target.value)}
          className="input mt-1"
        />
      </label>
      <label className="label">
        {t('unitPrice')}
        <input
          name="unitPrice"
          type="number"
          min="0"
          step="0.001"
          required
          value={unitPrice}
          onChange={(event) => setUnitPrice(event.target.value)}
          className="input mt-1"
        />
      </label>
      <label className="label">
        {t('sanitationAmount')}
        <input name="sanitationAmount" type="number" min="0" step="0.001" value={sanitationAmount} onChange={(event) => setSanitationAmount(event.target.value)} className="input mt-1" />
      </label>
      <label className="label">
        {t('fixedFee')}
        <input name="fixedFee" type="number" min="0" step="0.001" value={fixedFee} onChange={(event) => setFixedFee(event.target.value)} className="input mt-1" />
      </label>
      <label className="label sm:col-span-2">
        {t('sonedeInvoiceNumber')}
        <input name="sonedeInvoiceNumber" maxLength={100} className="input mt-1" />
      </label>
      <label className="label sm:col-span-2">
        {t('notes')}
        <textarea name="notes" rows={3} maxLength={2000} className="input mt-1" />
      </label>
      <div className="rounded-lg bg-slate-50 p-4 sm:col-span-2">
        <p className="text-sm text-slate-500">{t('estimatedTotal')}</p>
        <p className="mt-1 text-xl font-semibold text-slate-900">{formatAmount(total, locale as 'fr' | 'ar')}</p>
      </div>
      <div className="sm:col-span-2">
        <button type="submit" disabled={pending || meters.length === 0 || periods.length === 0} className="btn-primary">
          {pending ? t('saving') : t('submitForVerification')}
        </button>
        {meters.length === 0 && <p className="mt-2 text-sm text-slate-500">{t('noActiveMeters')}</p>}
        {periods.length === 0 && <p className="mt-2 text-sm text-slate-500">{t('noOpenPeriods')}</p>}
      </div>
    </form>
  )
}
