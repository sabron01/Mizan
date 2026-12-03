'use client'

import { useActionState } from 'react'
import { useTranslations } from 'next-intl'
import { purgeTrashAction, restoreTrashAction } from './actions'

type TrashEntity = 'meters' | 'places' | 'readings' | 'invoices'

interface Props {
  locale: string
  entity: TrashEntity
  id: string
  canManage: boolean
}

export function TrashActions({ locale, entity, id, canManage }: Props) {
  const t = useTranslations('trash')
  const restore = restoreTrashAction.bind(null, locale, entity, id)
  const [restoreState, restoreAction, restorePending] = useActionState(
    restore,
    {} as { ok?: boolean; error?: string },
  )
  const purge = purgeTrashAction.bind(null, locale, entity, id)
  const [purgeState, purgeAction, purgePending] = useActionState(
    purge,
    {} as { ok?: boolean; error?: string },
  )

  if (!canManage) return null

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex items-center gap-2">
        <form action={restoreAction}>
          <button type="submit" disabled={restorePending} className="btn-ghost px-3 py-1.5 text-xs">
            {restorePending ? '…' : t('restore')}
          </button>
        </form>
        <form action={purgeAction}>
          <button
            type="submit"
            disabled={purgePending}
            className="btn-ghost px-3 py-1.5 text-xs text-rose-600"
          >
            {purgePending ? '…' : t('purge')}
          </button>
        </form>
      </div>
      {restoreState?.error && <span className="text-xs text-rose-600">{restoreState.error}</span>}
      {purgeState?.error && (
        <span className="text-xs text-rose-600">
          {purgeState.error === 'PURGE_BLOCKED' ? t('purgeBlocked') : purgeState.error}
        </span>
      )}
    </div>
  )
}
