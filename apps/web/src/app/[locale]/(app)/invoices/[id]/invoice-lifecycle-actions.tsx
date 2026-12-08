'use client'

import { useActionState, useState } from 'react'
import { useTranslations } from 'next-intl'
import {
  deleteInvoiceDraftAction,
  recordPaymentAction,
  submitInvoiceAction,
  transitionInvoiceAction,
} from '../actions'
import { InvoiceValidateButton } from '../invoice-validate-button'

interface Props {
  locale: string
  id: string
  status: string
  outstanding: number
  isCreator: boolean
  canUpdate: boolean
  canValidate: boolean
  canDelete: boolean
}

export function InvoiceLifecycleActions({
  locale,
  id,
  status,
  outstanding,
  isCreator,
  canUpdate,
  canValidate,
  canDelete,
}: Props) {
  const t = useTranslations('invoices')
  const [reason, setReason] = useState('')
  const [reasonError, setReasonError] = useState(false)

  const [submitState, submitAction, submitPending] = useActionState(
    submitInvoiceAction.bind(null, locale, id),
    {} as { ok?: boolean; error?: string },
  )
  const [transitionState, transitionAction, transitionPending] = useActionState(
    transitionInvoiceAction.bind(null, locale, id),
    {} as { ok?: boolean; error?: string },
  )
  const [paymentState, paymentAction, paymentPending] = useActionState(
    recordPaymentAction.bind(null, locale, id),
    {} as { ok?: boolean; error?: string },
  )
  const [deleteState, deleteAction, deletePending] = useActionState(
    deleteInvoiceDraftAction.bind(null, locale, id),
    {} as { error?: string },
  )

  const showReasonActions =
    (status === 'to_verify' && canValidate) ||
    ((status === 'validated' || status === 'partially_paid') && (canUpdate || canValidate)) ||
    (status === 'disputed' && canValidate)

  const showPaymentForm =
    canUpdate && (status === 'validated' || status === 'partially_paid') && outstanding > 0.0005

  const hasAnyAction =
    (status === 'draft' && (canUpdate || canDelete)) ||
    (status === 'to_verify' && canValidate) ||
    showReasonActions ||
    showPaymentForm

  if (!hasAnyAction) return null

  const errorMessage =
    submitState?.error || transitionState?.error || paymentState?.error || deleteState?.error

  return (
    <div className="space-y-4">
      <div className="card space-y-4 p-5">
        <h3 className="text-sm font-semibold text-slate-800">{t('actions')}</h3>

        {errorMessage && (
          <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
            {t('lifecycleError')} ({errorMessage})
          </p>
        )}

        {status === 'to_verify' && canValidate && isCreator && (
          <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
            {t('selfValidationNote')}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-2">
          {status === 'draft' && canUpdate && (
            <form action={submitAction}>
              <button type="submit" disabled={submitPending} className="btn-primary">
                {submitPending ? '…' : t('submit')}
              </button>
            </form>
          )}

          {status === 'draft' && canDelete && (
            <form
              action={deleteAction}
              onSubmit={(event) => {
                if (!window.confirm(t('confirmDelete'))) {
                  event.preventDefault()
                }
              }}
            >
              <button
                type="submit"
                disabled={deletePending}
                className="btn-ghost text-rose-700 hover:bg-rose-50"
              >
                {deletePending ? '…' : t('deleteDraft')}
              </button>
            </form>
          )}

          {status === 'to_verify' && canValidate && !isCreator && (
            <InvoiceValidateButton locale={locale} id={id} className="btn-primary" />
          )}

          {status === 'disputed' && canValidate && (
            <form action={transitionAction}>
              <input type="hidden" name="mode" value="validate" />
              <input type="hidden" name="status" value="validated" />
              <input type="hidden" name="reason" value={reason} />
              <button type="submit" disabled={transitionPending} className="btn-primary">
                {transitionPending ? '…' : t('validate')}
              </button>
            </form>
          )}
        </div>

        {showReasonActions && (
          <form
            action={transitionAction}
            onSubmit={(event) => {
              if (!reason.trim()) {
                event.preventDefault()
                setReasonError(true)
              } else {
                setReasonError(false)
              }
            }}
            className="space-y-3 border-t border-slate-100 pt-4"
          >
            <input
              type="text"
              name="reason"
              value={reason}
              onChange={(event) => {
                setReason(event.target.value)
                if (reasonError) setReasonError(false)
              }}
              placeholder={t('reasonPlaceholder')}
              maxLength={500}
              className="input w-full"
            />
            {reasonError && <p className="text-xs text-rose-600">{t('reasonRequired')}</p>}
            <div className="flex flex-wrap gap-2">
              {status === 'to_verify' && canValidate && (
                <button
                  type="submit"
                  name="intent"
                  value="validate:draft"
                  disabled={transitionPending}
                  className="btn-ghost"
                >
                  {t('returnToDraft')}
                </button>
              )}
              {(status === 'validated' || status === 'partially_paid') && canUpdate && (
                <button
                  type="submit"
                  name="intent"
                  value="dispute:disputed"
                  disabled={transitionPending}
                  className="btn-ghost text-amber-700 hover:bg-amber-50"
                >
                  {t('dispute')}
                </button>
              )}
              {canValidate && (
                <>
                  <button
                    type="submit"
                    name="intent"
                    value="validate:cancelled"
                    disabled={transitionPending}
                    className="btn-ghost text-rose-700 hover:bg-rose-50"
                  >
                    {t('cancelInvoice')}
                  </button>
                  {(status === 'validated' || status === 'partially_paid' || status === 'disputed') && (
                    <button
                      type="submit"
                      name="intent"
                      value="validate:credit_note"
                      disabled={transitionPending}
                      className="btn-ghost text-purple-700 hover:bg-purple-50"
                    >
                      {t('creditNote')}
                    </button>
                  )}
                </>
              )}
            </div>
          </form>
        )}
      </div>

      {showPaymentForm && (
        <form action={paymentAction} className="card grid gap-3 p-5 sm:grid-cols-4">
          <h3 className="text-sm font-semibold text-slate-800 sm:col-span-4">
            {t('recordPayment')}
          </h3>
          <label className="label">
            {t('paymentAmount')}
            <input
              type="number"
              name="amount"
              min="0.001"
              max={outstanding.toFixed(3)}
              step="0.001"
              defaultValue={outstanding.toFixed(3)}
              required
              className="input mt-1"
            />
          </label>
          <label className="label">
            {t('paymentDate')}
            <input
              type="date"
              name="paymentDate"
              defaultValue={new Date().toISOString().slice(0, 10)}
              required
              className="input mt-1"
            />
          </label>
          <label className="label">
            {t('paymentMethod')}
            <select name="method" defaultValue="virement" className="input mt-1">
              <option value="virement">{t('method_virement')}</option>
              <option value="especes">{t('method_especes')}</option>
              <option value="cheque">{t('method_cheque')}</option>
            </select>
          </label>
          <label className="label">
            {t('paymentReference')}
            <input type="text" name="reference" maxLength={100} className="input mt-1" />
          </label>
          <div className="sm:col-span-4">
            <button type="submit" disabled={paymentPending} className="btn-primary">
              {paymentPending ? t('saving') : t('recordPayment')}
            </button>
          </div>
        </form>
      )}
    </div>
  )
}
