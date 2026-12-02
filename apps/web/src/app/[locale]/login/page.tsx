import { getTranslations } from 'next-intl/server'
import { Brand } from '@/components/brand'
import { Icon } from '@/components/icons'
import { LoginForm } from './login-form'

export default async function LoginPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>
  searchParams: Promise<{ changed?: string }>
}) {
  const { locale } = await params
  const { changed } = await searchParams
  const t = await getTranslations('auth')
  const tCommon = await getTranslations('common')

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      <section className="relative hidden overflow-hidden bg-gradient-to-br from-brand-900 via-brand-800 to-teal-950 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div
          className="pointer-events-none absolute -end-24 -top-24 h-96 w-96 rounded-full bg-brand-400/20 blur-3xl"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute -bottom-32 -start-16 h-96 w-96 rounded-full bg-teal-300/10 blur-3xl"
          aria-hidden
        />

        <div className="relative flex items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-white/10 ring-1 ring-white/20">
            <Icon name="droplet" className="h-5 w-5" />
          </span>
          <div className="leading-tight">
            <p className="text-lg font-semibold">Mizan</p>
            <p className="font-arabic text-sm text-brand-100">ميزان</p>
          </div>
        </div>

        <div className="relative max-w-md">
          <p className="mb-3 inline-flex rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-brand-100 ring-1 ring-white/15">
            {tCommon('organization')}
          </p>
          <h1 className="text-3xl font-semibold leading-tight tracking-tight">
            {t('subtitle')}
          </h1>
          <ul className="mt-8 space-y-3.5 text-sm text-brand-50/90">
            {[t('feature1'), t('feature2'), t('feature3')].map((feature) => (
              <li key={feature} className="flex items-start gap-3">
                <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-brand-400/20 text-brand-100">
                  <Icon name="check" className="h-3 w-3" />
                </span>
                {feature}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-brand-200/70">
          © {new Date().getFullYear()} {tCommon('organization')} — Mizan v0.1
        </p>
      </section>

      <section className="flex items-center justify-center px-5 py-12 sm:px-8">
        <div className="w-full max-w-sm">
          <div className="mb-8 lg:hidden">
            <Brand />
          </div>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900">{t('title')}</h2>
          <p className="mt-1.5 text-sm text-slate-500">{t('subtitle')}</p>

          {changed === '1' && (
            <div className="mt-6 flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-sm text-emerald-700">
              <Icon name="check" className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{t('passwordChanged')}</span>
            </div>
          )}

          <div className="mt-8">
            <LoginForm locale={locale} />
          </div>
        </div>
      </section>
    </div>
  )
}
