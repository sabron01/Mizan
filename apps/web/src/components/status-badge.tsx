import { INVOICE_STATUS_LABELS, type Locale } from '@mizan/shared'

const STYLES: Record<string, string> = {
  draft: 'bg-slate-100 text-slate-600 ring-slate-200',
  to_verify: 'bg-amber-50 text-amber-700 ring-amber-200',
  validated: 'bg-brand-50 text-brand-700 ring-brand-200',
  disputed: 'bg-rose-50 text-rose-700 ring-rose-200',
  partially_paid: 'bg-sky-50 text-sky-700 ring-sky-200',
  paid: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  cancelled: 'bg-slate-100 text-slate-500 ring-slate-200',
  credit_note: 'bg-violet-50 text-violet-700 ring-violet-200',
}

export function StatusBadge({ status, locale }: { status: string; locale: Locale }) {
  const label = INVOICE_STATUS_LABELS[status as keyof typeof INVOICE_STATUS_LABELS]
  const style = STYLES[status] ?? STYLES.draft

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${style}`}
    >
      {label ? label[locale] : status}
    </span>
  )
}
