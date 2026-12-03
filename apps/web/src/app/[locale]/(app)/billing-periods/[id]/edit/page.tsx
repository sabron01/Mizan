import { getTranslations } from 'next-intl/server'
import { apiFetch } from '@/lib/api'
import { getCurrentUser } from '@/lib/current-user'
import { Link } from '@/i18n/navigation'
import { PeriodForm } from '../../period-form'

interface Period {
  id: string
  exerciseId: string
  code: string
  labelFr: string
  labelAr: string | null
  startDate: string
  endDate: string
  status: 'open' | 'closed'
  exercise: { id: string; year: number; label: string; status: 'open' | 'closed' }
}

interface ExerciseOption {
  id: string
  year: number
  label: string
  status: 'open' | 'closed'
}

export default async function EditBillingPeriodPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>
}) {
  const { locale, id } = await params
  const t = await getTranslations('billing-periods')
  const common = await getTranslations('common')
  const user = await getCurrentUser()
  const canManage = user?.permissions.includes('periods.manage') ?? false

  if (!canManage) {
    return <div className="card py-12 text-center text-sm text-slate-500">{common('forbidden')}</div>
  }

  const [period, exercises] = await Promise.all([
    apiFetch<Period>(`/billing-periods/${id}`).catch(() => null),
    apiFetch<ExerciseOption[]>('/exercises').catch(() => []),
  ])
  if (!period || period.status === 'closed' || period.exercise.status !== 'open') {
    return <div className="card py-12 text-center text-sm text-slate-500">{common('empty')}</div>
  }

  return (
    <div className="space-y-5">
      <nav>
        <Link href={`/billing-periods/${id}`} className="btn-ghost px-3 py-1.5 text-xs">
          {common('back')}
        </Link>
      </nav>
      <div>
        <h2 className="text-xl font-semibold tracking-tight text-slate-900">{t('edit')}</h2>
        <p className="mt-1 text-sm text-slate-500">{period.code}</p>
      </div>
      <PeriodForm
        locale={locale}
        period={period}
        exercises={exercises
          .filter((exercise) => exercise.status === 'open')
          .map(({ id: exerciseId, year, label }) => ({ id: exerciseId, year, label }))}
      />
    </div>
  )
}
