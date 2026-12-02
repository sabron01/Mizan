'use client'

import { useState, useTransition } from 'react'
import { useTranslations } from 'next-intl'

import { Icon } from '@/components/icons'
import type { UserRow } from '@/lib/types'
import {
  deleteUserAction,
  resetPasswordAction,
  updateUserAction,
  type ResetPasswordResult,
} from './actions'

type Dialog = 'edit' | 'reset' | 'delete' | null

interface RoleOption {
  code: string
  labelFr: string
  labelAr: string
}

interface Feedback {
  ok: boolean
  text: string
}

function Modal({
  title,
  children,
  onClose,
  closeLabel,
}: {
  title: string
  children: React.ReactNode
  onClose: () => void
  closeLabel: string
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-5 shadow-xl"
      >
        <div className="mb-4 flex items-center justify-between gap-3">
          <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label={closeLabel}
            className="grid h-7 w-7 place-items-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            ×
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

export function UserActions({
  locale,
  user,
  roles,
  canDelete,
}: {
  locale: string
  user: UserRow
  roles: RoleOption[]
  canDelete: boolean
}) {
  const t = useTranslations('users')
  const tCommon = useTranslations('common')
  const [dialog, setDialog] = useState<Dialog>(null)
  const [pending, startTransition] = useTransition()
  const [feedback, setFeedback] = useState<Feedback | null>(null)
  const [generatedPassword, setGeneratedPassword] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  function open(next: Dialog) {
    setFeedback(null)
    setCopied(false)
    setDialog(next)
  }

  function messageFor(code: string | undefined, fallback: string): string {
    if (code === 'LAST_ADMIN_PROTECTED') return t('errorLastAdmin')
    if (code === 'CANNOT_DISABLE_SELF' || code === 'CANNOT_DELETE_SELF') return t('errorSelf')
    if (code === 'INVALID') return t('errorInvalid')
    return fallback
  }

  function submitUpdate(formData: FormData) {
    startTransition(async () => {
      const result = await updateUserAction(locale, user.id, formData)
      if (result.ok) {
        setDialog(null)
        setFeedback({ ok: true, text: t('updated') })
      } else {
        setFeedback({ ok: false, text: messageFor(result.error, t('updateError')) })
      }
    })
  }

  function confirmReset() {
    startTransition(async () => {
      const result: ResetPasswordResult = await resetPasswordAction(locale, user.id)
      if (result.ok && result.password) {
        setDialog(null)
        setGeneratedPassword(result.password)
        setFeedback({ ok: true, text: t('resetDone') })
      } else {
        setFeedback({ ok: false, text: t('resetError') })
      }
    })
  }

  function confirmDelete() {
    startTransition(async () => {
      const result = await deleteUserAction(locale, user.id)
      if (result.ok) {
        setDialog(null)
        setFeedback({ ok: true, text: t('deleted') })
      } else {
        setFeedback({ ok: false, text: messageFor(result.error, t('deleteError')) })
      }
    })
  }

  async function copyPassword() {
    if (!generatedPassword) return
    try {
      await navigator.clipboard.writeText(generatedPassword)
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => open('edit')}
          className="rounded-md px-2 py-1 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
        >
          {t('edit')}
        </button>
        <button
          type="button"
          onClick={() => open('reset')}
          className="rounded-md px-2 py-1 text-xs font-medium text-amber-700 transition-colors hover:bg-amber-50"
        >
          {t('reset')}
        </button>
        {canDelete && (
          <button
            type="button"
            onClick={() => open('delete')}
            className="rounded-md px-2 py-1 text-xs font-medium text-rose-600 transition-colors hover:bg-rose-50"
          >
            {t('delete')}
          </button>
        )}
      </div>

      {feedback && !generatedPassword && (
        <span
          role="status"
          className={`inline-flex items-center gap-1 text-[11px] ${
            feedback.ok ? 'text-emerald-600' : 'text-rose-600'
          }`}
        >
          <Icon name={feedback.ok ? 'check' : 'alert'} className="h-3 w-3" />
          {feedback.text}
        </span>
      )}

      {dialog === 'edit' && (
        <Modal
          title={t('editTitle')}
          closeLabel={tCommon('close')}
          onClose={() => setDialog(null)}
        >
          <form
            action={(formData) => submitUpdate(formData)}
            className="space-y-4 text-start"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor={`firstName-${user.id}`} className="label">
                  {t('firstName')}
                </label>
                <input
                  id={`firstName-${user.id}`}
                  name="firstName"
                  defaultValue={user.firstName}
                  required
                  className="input"
                />
              </div>
              <div>
                <label htmlFor={`lastName-${user.id}`} className="label">
                  {t('lastName')}
                </label>
                <input
                  id={`lastName-${user.id}`}
                  name="lastName"
                  defaultValue={user.lastName}
                  required
                  className="input"
                />
              </div>
            </div>

            <div>
              <label htmlFor={`phone-${user.id}`} className="label">
                {t('phone')}
              </label>
              <input
                id={`phone-${user.id}`}
                name="phone"
                defaultValue={user.phone ?? ''}
                className="input"
              />
            </div>

            <div className="flex items-center gap-2">
              <input
                id={`active-${user.id}`}
                name="isActive"
                type="checkbox"
                defaultChecked={user.isActive}
                className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
              />
              <label htmlFor={`active-${user.id}`} className="text-sm text-slate-700">
                {t('activeAccount')}
              </label>
            </div>

            <fieldset>
              <legend className="label">{t('roles')}</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {roles.map((role) => (
                  <label
                    key={role.code}
                    className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
                  >
                    <input
                      type="checkbox"
                      name="roles"
                      value={role.code}
                      defaultChecked={user.roles.some((r) => r.code === role.code)}
                      className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                    />
                    <span>{locale === 'ar' ? role.labelAr : role.labelFr}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <div className="flex items-center gap-3">
              <button type="submit" disabled={pending} className="btn-primary">
                {pending ? t('saving') : tCommon('save')}
              </button>
              <button type="button" onClick={() => setDialog(null)} className="btn-ghost">
                {tCommon('cancel')}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {dialog === 'reset' && (
        <Modal
          title={t('resetTitle')}
          closeLabel={tCommon('close')}
          onClose={() => setDialog(null)}
        >
          <div className="space-y-4 text-start">
            <p className="text-sm text-slate-600">{t('resetHint')}</p>
            <div className="flex items-center gap-3">
              <button type="button" onClick={confirmReset} disabled={pending} className="btn-primary">
                {pending ? t('saving') : t('resetConfirm')}
              </button>
              <button type="button" onClick={() => setDialog(null)} className="btn-ghost">
                {tCommon('cancel')}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {dialog === 'delete' && (
        <Modal
          title={t('deleteTitle')}
          closeLabel={tCommon('close')}
          onClose={() => setDialog(null)}
        >
          <div className="space-y-4 text-start">
            <p className="text-sm text-slate-600">{t('deleteHint')}</p>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={confirmDelete}
                disabled={pending}
                className="inline-flex items-center justify-center rounded-lg bg-rose-600 px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-rose-700 disabled:opacity-60"
              >
                {pending ? t('saving') : t('deleteConfirm')}
              </button>
              <button type="button" onClick={() => setDialog(null)} className="btn-ghost">
                {tCommon('cancel')}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {generatedPassword && (
        <Modal
          title={t('resetDone')}
          closeLabel={tCommon('close')}
          onClose={() => {
            setGeneratedPassword(null)
            setFeedback(null)
          }}
        >
          <div className="space-y-4 text-start">
            <p className="text-sm text-slate-600">{t('newPassword')}</p>
            <code className="block break-all rounded-lg bg-slate-900 px-3 py-2 font-mono text-sm text-white">
              {generatedPassword}
            </code>
            <div className="flex items-center gap-3">
              <button type="button" onClick={copyPassword} className="btn-primary">
                {copied ? t('copied') : t('copy')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setGeneratedPassword(null)
                  setFeedback(null)
                }}
                className="btn-ghost"
              >
                {tCommon('close')}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}
