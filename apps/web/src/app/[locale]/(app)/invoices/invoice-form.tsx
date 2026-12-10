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

export function InvoiceForm({
  locale,
  meters,
  periods,
  tariffs,
}: {
  locale: string
  meters: MeterRow[]
  periods: PeriodOption[]
  tariffs: TariffOption[]
}) {
  const t = useTranslations('invoices')
  const common = useTranslations('common')
  const action = createInvoiceAction.bind(null, locale)
  const [state, formAction, pending] = useActionState(action, {} as { error?: string })
  const [quantity, setQuantity] = useState('')
  const [readingMode, setReadingMode] = useState('actual_index')
  const [waterAmountInput, setWaterAmountInput] = useState('')
  const [meterId, setMeterId] = useState('')
  const [periodId, setPeriodId] = useState('')
  const [invoiceDate, setInvoiceDate] = useState(new Date().toISOString().slice(0, 10))
  const tariff = useMemo(() => {
    const meter = meters.find((item) => item.id === meterId)
    const period = periods.find((item) => item.id === periodId)
    if (!meter || !period || !invoiceDate) return null
    return tariffs
      .filter((item) =>
        item.categoryId === meter.place.category.id &&
        item.exerciseId === period.exerciseId &&
        item.validFrom.slice(0, 10) <= invoiceDate &&
        (!item.validTo || item.validTo.slice(0, 10) >= invoiceDate),
      )
      .sort((a, b) => b.validFrom.localeCompare(a.validFrom))[0] ?? null
  }, [invoiceDate, meterId, meters, periodId, periods, tariffs])
  const sanitationAmount = (Number(quantity) || 0) * Number(tariff?.sanitationRate ?? 0)
  const fixedFee = Number(tariff?.fixedFee ?? 0)
  const calculatedWaterAmount = readingMode === 'no_new_index'
    ? Number(waterAmountInput) || 0
    : (Number(quantity) || 0) * Number(tariff?.pricePerM3 ?? 0)
  const total = useMemo(
    () => calculatedWaterAmount + sanitationAmount + fixedFee,
    [calculatedWaterAmount, sanitationAmount, fixedFee],
  )
  const errors: Record<string, string> = {
    PERIOD_CLOSED: 'periodClosed',
    INVALID_DUE_DATE: 'invalidDueDate',
    METER_NOT_FOUND: 'meterUnavailable',
    PERIOD_NOT_FOUND: 'periodUnavailable',
    TARIFF_NOT_FOUND: 'noTariff',
    REAL_INDEX_REQUIRED: 'realIndexRequired',
    BILLED_QUANTITY_MISMATCH: 'billedQuantityMismatch',
    ESTIMATED_QUANTITY_REQUIRED: 'estimatedQuantityRequired',
    WATER_AMOUNT_REQUIRED: 'waterAmountRequired',
    INVOICE_PERIOD_REQUIRED: 'invoicePeriodRequired',
    INVALID_INVOICE_PERIOD: 'invalidInvoicePeriod',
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
        <select name="meterId" required value={meterId} onChange={(event) => setMeterId(event.target.value)} className="input mt-1">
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
        <select name="periodId" required value={periodId} onChange={(event) => setPeriodId(event.target.value)} className="input mt-1">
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
        <input name="invoiceDate" type="date" required value={invoiceDate} onChange={(event) => setInvoiceDate(event.target.value)} className="input mt-1" />
      </label>
      <label className="label">
        {t('dueDate')}
        <input name="dueDate" type="date" className="input mt-1" />
      </label>
      <label className="label">
        {t('readingMode')}
        <select name="readingMode" value={readingMode} onChange={(event) => setReadingMode(event.target.value)} className="input mt-1">
          <option value="actual_index">{t('actualIndexMode')}</option>
          <option value="estimated_index">{t('estimatedIndexMode')}</option>
          <option value="no_new_index">{t('noNewIndexMode')}</option>
        </select>
      </label>
      <label className="label">
        {t('quantity')}
        <input
          name="billedConsumptionM3"
          type="number"
          min="0"
          step="0.001"
          required={readingMode === 'estimated_index'}
          disabled={readingMode === 'no_new_index'}
          value={readingMode === 'no_new_index' ? '' : quantity}
          onChange={(event) => setQuantity(event.target.value)}
          className="input mt-1"
        />
      </label>
      {readingMode === 'actual_index' && (
        <>
          <label className="label">
            {t('previousRealIndex')}
            <input name="previousIndex" type="number" min="0" step="0.001" required className="input mt-1" />
          </label>
          <label className="label">
            {t('currentRealIndex')}
            <input name="currentIndex" type="number" min="0" step="0.001" required className="input mt-1" />
          </label>
        </>
      )}
      <label className="label">
        {t('unitPrice')}
        <input name="unitPrice" type="number" value={tariff?.pricePerM3 ?? ''} readOnly className="input mt-1" />
      </label>
      {readingMode === 'no_new_index' && (
        <label className="label">
          {t('sonedeWaterAmount')}
          <input name="waterAmount" type="number" min="0" step="0.001" required value={waterAmountInput} onChange={(event) => setWaterAmountInput(event.target.value)} className="input mt-1" />
        </label>
      )}
      <label className="label">
        {t('sonedePeriodStart')}
        <input name="periodStart" type="date" required className="input mt-1" />
      </label>
      <label className="label">
        {t('sonedePeriodEnd')}
        <input name="periodEnd" type="date" required className="input mt-1" />
      </label>
      <label className="label">
        {t('sanitationAmount')}
        <input name="sanitationAmount" type="number" value={sanitationAmount.toFixed(3)} readOnly className="input mt-1" />
      </label>
      <label className="label">
        {t('fixedFee')}
        <input name="fixedFee" type="number" value={fixedFee.toFixed(3)} readOnly className="input mt-1" />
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
        {!tariff && readingMode !== 'no_new_index' && meterId && periodId && <p className="mb-2 text-sm text-rose-700">{t('noTariff')}</p>}
        <p className="text-sm text-slate-500">{t('estimatedTotal')}</p>
        <p className="mt-1 text-xl font-semibold text-slate-900">{formatAmount(total, locale as 'fr' | 'ar')}</p>
      </div>
      <div className="sm:col-span-2">
        <button type="submit" disabled={pending || meters.length === 0 || periods.length === 0 || (readingMode !== 'no_new_index' && !tariff)} className="btn-primary">
          {pending ? t('saving') : t('submitForVerification')}
        </button>
        {meters.length === 0 && <p className="mt-2 text-sm text-slate-500">{t('noActiveMeters')}</p>}
        {periods.length === 0 && <p className="mt-2 text-sm text-slate-500">{t('noOpenPeriods')}</p>}
      </div>
    </form>
  )
}
