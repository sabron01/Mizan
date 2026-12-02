import { getTranslations } from 'next-intl/server'
import { Icon, type IconName } from './icons'

export async function ModulePlaceholder({ icon }: { icon: IconName }) {
  const t = await getTranslations('placeholder')

  return (
    <div className="card flex flex-col items-center justify-center gap-3 px-6 py-20 text-center">
      <span className="grid h-14 w-14 place-items-center rounded-2xl bg-brand-50 text-brand-600">
        <Icon name={icon} className="h-7 w-7" />
      </span>
      <h2 className="text-lg font-semibold text-slate-900">{t('title')}</h2>
      <p className="max-w-md text-sm text-slate-500">{t('description')}</p>
    </div>
  )
}
