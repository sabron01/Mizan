import { Icon } from './icons'

export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-sm">
        <Icon name="droplet" className="h-5 w-5" />
      </span>
      {!compact && (
        <span className="leading-tight">
          <span className="block text-base font-semibold tracking-tight text-slate-900">
            Mizan <span className="font-arabic text-slate-400">/ ميزان</span>
          </span>
          <span className="block text-[11px] font-medium uppercase tracking-wider text-slate-500">
            Eau &amp; Assainissement
          </span>
        </span>
      )}
    </div>
  )
}
