'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { ApiError, apiFetch } from '@/lib/api'

export async function createInvoiceAction(
  locale: string,
  _previous: { error?: string },
  formData: FormData,
) {
  const number = (key: string) => Number(formData.get(key) ?? 0)
  const text = (key: string) => String(formData.get(key) ?? '').trim()
  const intent = text('intent') || 'submit'

  const lines: Array<Record<string, unknown>> = [
    {
      type: 'water',
      labelFr: 'Eau',
      labelAr: 'الماء',
      quantity: text('billedConsumptionM3') ? number('billedConsumptionM3') : null,
      unitPrice: number('unitPrice'),
      ...(text('waterAmount') ? { amount: number('waterAmount') } : {}),
      position: 0,
    },
  ]

  const sanitationAmount = number('sanitationAmount')
  if (sanitationAmount > 0) {
    lines.push({
      type: 'sanitation',
      labelFr: 'Assainissement',
      labelAr: 'التطهير',
      quantity: 1,
      unitPrice: sanitationAmount,
      position: 1,
    })
  }

  const fixedFee = number('fixedFee')
  if (fixedFee > 0) {
    lines.push({
      type: 'fixed',
      labelFr: 'Redevance fixe',
      labelAr: 'رسم ثابت',
      quantity: 1,
      unitPrice: fixedFee,
      position: 2,
    })
  }

  const body = {
    meterId: text('meterId'),
    periodId: text('periodId') || null,
    invoiceDate: text('invoiceDate'),
    dueDate: text('dueDate') || null,
    periodStart: text('periodStart') || null,
    periodEnd: text('periodEnd') || null,
    readingMode: text('readingMode') || 'actual_index',
    previousIndex: text('previousIndex') ? number('previousIndex') : null,
    currentIndex: text('currentIndex') ? number('currentIndex') : null,
    billedConsumptionM3: text('readingMode') === 'no_new_index'
      ? null
      : (text('billedConsumptionM3') ? number('billedConsumptionM3') : null),
    waterAmount: text('waterAmount') ? number('waterAmount') : null,
    sonedeInvoiceNumber: text('sonedeInvoiceNumber') || null,
    notes: text('notes') || null,
    paidAmount: 0,
    lines,
  }

  let createdId: string
  try {
    const invoice = await apiFetch<{ id: string }>('/invoices', {
      method: 'POST',
      body: JSON.stringify(body),
    })
    createdId = invoice.id
    if (intent !== 'draft') {
      await apiFetch(`/invoices/${invoice.id}/submit`, {
        method: 'POST',
        body: JSON.stringify({}),
      })
    }
  } catch (error) {
    return { error: error instanceof ApiError ? error.code : 'ERROR' }
  }

  revalidatePath(`/${locale}/invoices`)
  redirect(`/${locale}/invoices/${createdId}`)
}

export async function validateInvoiceAction(
  locale: string,
  id: string,
  _previous: { ok?: boolean; error?: string },
) {
  try {
    await apiFetch(`/invoices/${id}/validate`, {
      method: 'POST',
      body: JSON.stringify({ status: 'validated' }),
    })
    revalidatePath(`/${locale}/invoices`)
    revalidatePath(`/${locale}/invoices/${id}`)
    return { ok: true as const }
  } catch (error) {
    return { error: error instanceof ApiError ? error.code : 'ERROR' }
  }
}

export async function submitInvoiceAction(
  locale: string,
  id: string,
  _previous: { ok?: boolean; error?: string },
) {
  try {
    await apiFetch(`/invoices/${id}/submit`, {
      method: 'POST',
      body: JSON.stringify({}),
    })
    revalidatePath(`/${locale}/invoices`)
    revalidatePath(`/${locale}/invoices/${id}`)
    return { ok: true as const }
  } catch (error) {
    return { error: error instanceof ApiError ? error.code : 'ERROR' }
  }
}

export async function transitionInvoiceAction(
  locale: string,
  id: string,
  _previous: { ok?: boolean; error?: string },
  formData: FormData,
) {
  const intent = String(formData.get('intent') ?? '').trim()
  const [parsedMode, parsedStatus] = intent.includes(':') ? intent.split(':') : ['', '']
  const status = parsedStatus || String(formData.get('status') ?? '').trim()
  const mode = parsedMode || String(formData.get('mode') ?? 'validate').trim()
  const reason = String(formData.get('reason') ?? '').trim()

  try {
    if (mode === 'dispute') {
      await apiFetch(`/invoices/${id}/dispute`, {
        method: 'POST',
        body: JSON.stringify({ reason }),
      })
    } else {
      await apiFetch(`/invoices/${id}/validate`, {
        method: 'POST',
        body: JSON.stringify({ status, ...(reason ? { reason } : {}) }),
      })
    }
    revalidatePath(`/${locale}/invoices`)
    revalidatePath(`/${locale}/invoices/${id}`)
    return { ok: true as const }
  } catch (error) {
    return { error: error instanceof ApiError ? error.code : 'ERROR' }
  }
}

export async function recordPaymentAction(
  locale: string,
  id: string,
  _previous: { ok?: boolean; error?: string },
  formData: FormData,
) {
  const amount = Number(formData.get('amount') ?? 0)
  const paymentDate = String(formData.get('paymentDate') ?? '').trim()
  const method = String(formData.get('method') ?? 'virement').trim()
  const reference = String(formData.get('reference') ?? '').trim() || null

  try {
    await apiFetch(`/invoices/${id}/payments`, {
      method: 'POST',
      body: JSON.stringify({ amount, paymentDate, method, reference }),
    })
    revalidatePath(`/${locale}/invoices`)
    revalidatePath(`/${locale}/invoices/${id}`)
    return { ok: true as const }
  } catch (error) {
    return { error: error instanceof ApiError ? error.code : 'ERROR' }
  }
}

export async function deleteInvoiceDraftAction(
  locale: string,
  id: string,
  _previous: { error?: string },
) {
  try {
    await apiFetch(`/invoices/${id}`, { method: 'DELETE' })
  } catch (error) {
    return { error: error instanceof ApiError ? error.code : 'ERROR' }
  }
  revalidatePath(`/${locale}/invoices`)
  redirect(`/${locale}/invoices`)
}
