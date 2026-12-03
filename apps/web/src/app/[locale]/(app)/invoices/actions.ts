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

  const lines: Array<Record<string, unknown>> = [
    {
      type: 'water',
      labelFr: 'Eau',
      labelAr: 'الماء',
      quantity: number('quantity'),
      unitPrice: number('unitPrice'),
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
    sonedeInvoiceNumber: text('sonedeInvoiceNumber') || null,
    notes: text('notes') || null,
    paidAmount: 0,
    lines,
  }

  try {
    const invoice = await apiFetch<{ id: string }>('/invoices', {
      method: 'POST',
      body: JSON.stringify(body),
    })
    await apiFetch(`/invoices/${invoice.id}/submit`, {
      method: 'POST',
      body: JSON.stringify({}),
    })
  } catch (error) {
    return { error: error instanceof ApiError ? error.code : 'ERROR' }
  }

  revalidatePath(`/${locale}/invoices`)
  redirect(`/${locale}/invoices`)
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
