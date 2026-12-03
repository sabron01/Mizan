import { getTranslations } from 'next-intl/server'
import { apiFetch } from '@/lib/api'
import { getCurrentUser } from '@/lib/current-user'
import { Link } from '@/i18n/navigation'
import { PeriodForm } from '../period-form'

interface ExerciseOption {
  id: string
  year: number
  label: string
  status: 'open' | 'closed'
}

export default async function NewBillingPeriodPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  const t = await getTranslations('billing-periods')
  const tCommon = await getTranslations('common')
  const user = await getCurrentUser()
  const canManage = user?.permissions.includes('periods.manage') ?? false

  if (!canManage) {
    return <div className="card py-12 text-center text-sm text-slate-500">{tCommon('forbidden')}</div>
  }

  const exercises = await apiFetch<ExerciseOption[]>('/exercises').catch(() => [])
  const openExercises = exercises.filter((exercise) => exercise.status === 'open')

  return (
    <div className="space-y-5">
      <nav>
        <Link href="/billing-periods" className="btn-ghost px-3 py-1.5 text-xs">
          {tCommon('back')}
        </Link>
      </nav>
      <div>
        <h2 className="text-xl font-semibold tracking-tight text-slate-900">{t('newPeriod')}</h2>
        <p className="mt-1 text-sm text-slate-500">{t('createHint')}</p>
      </div>
      <PeriodForm
        locale={locale}
        exercises={openExercises.map((exercise) => ({
          id: exercise.id,
          year: exercise.year,
          label: exercise.label,
        }))}
      />
    </div>
  )
}
