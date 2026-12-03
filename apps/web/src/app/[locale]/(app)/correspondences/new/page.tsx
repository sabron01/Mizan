import { getTranslations } from 'next-intl/server'
import { apiFetch } from '@/lib/api'
import { getCurrentUser } from '@/lib/current-user'
import type { CorrespondenceTemplateRow } from '@/lib/types'
import { CorrespondenceForm } from '../correspondences-form'

export default async function CorrespondencesNewPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  const t = await getTranslations('correspondence')
  const user = await getCurrentUser()
  const canCreate = user?.permissions.includes('correspondences.create') ?? false

  if (!canCreate) {
    return <div className="card py-12 text-center">{t('unavailable')}</div>
  }

  const templates = await apiFetch<{ data: CorrespondenceTemplateRow[] }>(`/correspondences/templates?pageSize=100`).catch(
    () => null,
  )

  return (
    <div className="space-y-5">
      <h2 className="text-xl font-semibold tracking-tight text-slate-900">{t('new')}</h2>
      <CorrespondenceForm locale={locale} templates={templates?.data ?? []} />
    </div>
  )
}
