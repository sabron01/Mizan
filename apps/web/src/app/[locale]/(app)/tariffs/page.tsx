import { getTranslations } from 'next-intl/server'
import { apiFetch } from '@/lib/api'
import { getCurrentUser } from '@/lib/current-user'
import type { CategoryRow } from '@/lib/types'
import { TariffForm } from './tariff-form'
import { TariffRowActions } from './tariff-row-actions'

interface TariffRow {
  id: string
  categoryId: string
  exerciseId: string
  pricePerM3: string
  sanitationRate: string
  fixedFee: string
  validFrom: string
  validTo: string | null
  category: { id: string; code: string; labelFr: string; labelAr: string | null }
  exercise: { id: string; year: number; label: string }
}

interface ExerciseOption {
  id: string
  year: number
  label: string
  status: 'open' | 'closed'
}

const fmt = (value: string | number, digits = 3) => Number(value).toFixed(digits)

export default async function TariffsPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  const t = await getTranslations('tariffs')
  const user = await getCurrentUser()
  const canManage = user?.permissions.includes('tariffs.manage') ?? false

  const [tariffs, categories, exercises] = await Promise.all([
    apiFetch<TariffRow[]>('/tariffs').catch(() => null),
    apiFetch<CategoryRow[]>('/categories').catch(() => []),
    apiFetch<ExerciseOption[]>('/exercises').catch(() => []),
  ])
  const rows = tariffs ?? []
  const exerciseOptions = exercises.map((exercise) => ({
    id: exercise.id,
    year: exercise.year,
    label: exercise.label,
  }))

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-900">{t('title')}</h2>
          <p className="mt-1 text-sm text-slate-500">{t('subtitle', { count: rows.length })}</p>
        </div>
        {canManage && (
          <TariffForm locale={locale} categories={categories} exercises={exerciseOptions} />
        )}
      </div>

      {!tariffs ? (
        <div className="card py-12 text-center text-sm text-slate-500">{t('unavailable')}</div>
      ) : rows.length === 0 ? (
        <div className="card flex flex-col items-center gap-3 py-16 text-center">
          <p className="text-sm text-slate-500">{t('empty')}</p>
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  <th className="th">{t('category')}</th>
                  <th className="th">{t('exercise')}</th>
                  <th className="th">{t('pricePerM3')}</th>
                  <th className="th">{t('sanitationRate')}</th>
                  <th className="th">{t('fixedFee')}</th>
                  <th className="th">{t('validFrom')}</th>
                  <th className="th">{t('validTo')}</th>
                  {canManage && <th className="th">{t('actions')}</th>}
                </tr>
              </thead>
              <tbody>
                {rows.map((tariff) => (
                  <tr key={tariff.id} className="hover:bg-slate-50/60">
                    <td className="td font-medium text-slate-900">
                      {locale === 'ar'
                        ? tariff.category.labelAr || tariff.category.labelFr
                        : tariff.category.labelFr}
                    </td>
                    <td className="td text-slate-600">{tariff.exercise.year}</td>
                    <td className="td text-slate-600">{fmt(tariff.pricePerM3)}</td>
                    <td className="td text-slate-600">{fmt(tariff.sanitationRate, 4)}</td>
                    <td className="td text-slate-600">{fmt(tariff.fixedFee)}</td>
                    <td className="td text-slate-600">{tariff.validFrom.slice(0, 10)}</td>
                    <td className="td text-slate-600">
                      {tariff.validTo ? tariff.validTo.slice(0, 10) : '—'}
                    </td>
                    {canManage && (
                      <td className="td">
                        <TariffRowActions
                          locale={locale}
                          categories={categories}
                          exercises={exerciseOptions}
                          tariff={{
                            id: tariff.id,
                            categoryId: tariff.categoryId,
                            exerciseId: tariff.exerciseId,
                            pricePerM3: tariff.pricePerM3,
                            sanitationRate: tariff.sanitationRate,
                            fixedFee: tariff.fixedFee,
                            validFrom: tariff.validFrom,
                            validTo: tariff.validTo,
                          }}
                        />
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
