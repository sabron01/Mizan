'use client'

import { useActionState } from 'react'
import { createMeterScheduleAction } from './actions'

const MONTHS = [
  'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
  'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre',
]

export function ScheduleForm({ locale, meterId }: { locale: string; meterId: string }) {
  const action = createMeterScheduleAction.bind(null, locale, meterId)
  const [state, formAction, pending] = useActionState(action, {} as { ok?: boolean; error?: string })
  return (
    <form action={formAction} className="card grid gap-3 p-4 sm:grid-cols-4">
      <label className="label">
        Mois de départ
        <select name="startMonth" className="input mt-1" defaultValue={String(new Date().getMonth() + 1)}>
          {MONTHS.map((month, index) => <option key={month} value={index + 1}>{month}</option>)}
        </select>
      </label>
      <label className="label">
        Durée du cycle
        <select name="cycleMonths" className="input mt-1" defaultValue="3">
          {[1, 2, 3, 4, 6, 12].map((value) => <option key={value} value={value}>{value} mois</option>)}
        </select>
      </label>
      <p className="sm:col-span-4 text-xs text-slate-500">Pour un compteur déjà configuré, le changement prendra effet au prochain cycle complet ; le mois de départ sera calculé automatiquement.</p>
      <label className="label sm:col-span-2">
        Motif (facultatif)
        <input name="reason" maxLength={500} className="input mt-1" placeholder="Motif du changement" />
      </label>
      <div className="sm:col-span-4 flex flex-wrap items-center gap-3">
        <button className="btn-primary" disabled={pending} type="submit">
          {pending ? 'Enregistrement…' : 'Enregistrer le calendrier'}
        </button>
        {state.error && <p role="alert" className="text-sm text-red-700">{state.error === 'SCHEDULE_NOT_STARTED' ? 'Un calendrier futur est déjà programmé.' : 'Enregistrement impossible. Vérifiez les informations.'}</p>}
        {state.ok && <p className="text-sm text-emerald-700">Calendrier enregistré.</p>}
      </div>
    </form>
  )
}
