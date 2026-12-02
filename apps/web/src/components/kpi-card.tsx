import { Icon, type IconName } from './icons'

type Tone = 'brand' | 'amber' | 'rose' | 'slate' | 'sky'

const TONES: Record<Tone, { bg: string; text: string }> = {
  brand: { bg: 'bg-brand-50', text: 'text-brand-700' },
  amber: { bg: 'bg-amber-50', text: 'text-amber-700' },
  rose: { bg: 'bg-rose-50', text: 'text-rose-700' },
  slate: { bg: 'bg-slate-100', text: 'text-slate-600' },
  sky: { bg: 'bg-sky-50', text: 'text-sky-700' },
}

export function KpiCard({
  label,
  value,
  hint,
  icon,
  tone = 'brand',
}: {
  label: string
  value: string
  hint?: string
  icon: IconName
  tone?: Tone
}) {
  const colors = TONES[tone]
  return (
    <div className="card p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
          <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">{value}</p>
          {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
        </div>
        <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-lg ${colors.bg} ${colors.text}`}>
          <Icon name={icon} className="h-5 w-5" />
        </span>
      </div>
    </div>
  )
}
