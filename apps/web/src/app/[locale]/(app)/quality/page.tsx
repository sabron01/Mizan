import { getTranslations } from 'next-intl/server'
import { apiFetch } from '@/lib/api'

interface AnomalyItem {
  type: string
  id: string
  label: string
  detail?: string
}

interface AnomalyReport {
  generatedAt: string
  counts: {
    duplicates: number
    orphans: number
    inconsistencies: number
    missingTranslations: number
    total: number
  }
  duplicates: AnomalyItem[]
  orphans: AnomalyItem[]
  inconsistencies: AnomalyItem[]
  missingTranslations: AnomalyItem[]
}

export default async function QualityPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  const t = await getTranslations('quality')

  const report = await apiFetch<AnomalyReport>('/quality/anomalies').catch(() => null)

  const sections = report
    ? [
        { key: 'duplicates', items: report.duplicates, count: report.counts.duplicates },
        { key: 'orphans', items: report.orphans, count: report.counts.orphans },
        { key: 'inconsistencies', items: report.inconsistencies, count: report.counts.inconsistencies },
        {
          key: 'missingTranslations',
          items: report.missingTranslations,
          count: report.counts.missingTranslations,
        },
      ]
    : []

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-semibold tracking-tight text-slate-900">{t('title')}</h2>
        <p className="mt-1 text-sm text-slate-500">{t('subtitle')}</p>
      </div>

      {!report ? (
        <div className="card py-12 text-center text-sm text-slate-500">{t('unavailable')}</div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-4">
            <div className="card p-5">
              <p className="text-xs text-slate-500 uppercase">{t('duplicates')}</p>
              <p className="text-lg font-semibold">{report.counts.duplicates}</p>
            </div>
            <div className="card p-5">
              <p className="text-xs text-slate-500 uppercase">{t('orphans')}</p>
              <p className="text-lg font-semibold">{report.counts.orphans}</p>
            </div>
            <div className="card p-5">
              <p className="text-xs text-slate-500 uppercase">{t('inconsistencies')}</p>
              <p className="text-lg font-semibold">{report.counts.inconsistencies}</p>
            </div>
            <div className="card p-5">
              <p className="text-xs text-slate-500 uppercase">{t('missingTranslations')}</p>
              <p className="text-lg font-semibold">{report.counts.missingTranslations}</p>
            </div>
          </div>

          {report.counts.total === 0 ? (
            <div className="card flex flex-col items-center gap-3 py-16 text-center">
              <p className="text-sm text-slate-500">{t('empty')}</p>
            </div>
          ) : (
            sections
              .filter((section) => section.items.length > 0)
              .map((section) => (
                <div key={section.key} className="card overflow-hidden">
                  <div className="border-b border-slate-100 px-5 py-4">
                    <h3 className="text-sm font-semibold text-slate-800">
                      {t(section.key)} · {section.count}
                    </h3>
                  </div>
                  <ul className="divide-y divide-slate-100">
                    {section.items.map((item, index) => (
                      <li key={`${item.type}-${item.id}-${index}`} className="px-5 py-3">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <p className="text-sm font-medium text-slate-800">{item.label}</p>
                          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
                            {t.has(`type_${item.type}`) ? t(`type_${item.type}`) : item.type}
                          </span>
                        </div>
                        {item.detail && <p className="mt-1 text-xs text-slate-500">{item.detail}</p>}
                      </li>
                    ))}
                  </ul>
                </div>
              ))
          )}

          <p className="text-xs text-slate-400">{t('generatedAt')} {report.generatedAt}</p>
        </>
      )}
    </div>
  )
}
