import type { Locale } from './enums'

const AMOUNT_FORMAT: Record<Locale, Intl.NumberFormatOptions> = {
  fr: { minimumFractionDigits: 3, maximumFractionDigits: 3, useGrouping: true },
  ar: { minimumFractionDigits: 3, maximumFractionDigits: 3, useGrouping: true },
}

/** Formate un montant en dinars tunisiens (toujours en chiffres occidentaux). */
export function formatAmount(value: number | string | null | undefined, locale: Locale = 'fr'): string {
  const n = typeof value === 'string' ? Number(value) : (value ?? 0)
  if (!Number.isFinite(n)) return locale === 'fr' ? '0,000 DT' : '0,000 د.ت'
  const formatted = new Intl.NumberFormat(locale === 'fr' ? 'fr-TN' : 'ar-TN', {
    ...AMOUNT_FORMAT[locale],
    numberingSystem: 'latn',
  }).format(n)
  return `${formatted} ${locale === 'fr' ? 'DT' : 'د.ت'}`
}

/** Formate une quantité en mètres cubes. */
export function formatQuantity(value: number | string | null | undefined, locale: Locale = 'fr'): string {
  const n = typeof value === 'string' ? Number(value) : (value ?? 0)
  if (!Number.isFinite(n)) return locale === 'fr' ? '0 m³' : '0 م³'
  const formatted = new Intl.NumberFormat(locale === 'fr' ? 'fr-TN' : 'ar-TN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 3,
    numberingSystem: 'latn',
  }).format(n)
  return `${formatted} ${locale === 'fr' ? 'm³' : 'م³'}`
}

export function formatDate(value: Date | string | null | undefined, locale: Locale = 'fr'): string {
  if (!value) return '—'
  const d = typeof value === 'string' ? new Date(value) : value
  if (Number.isNaN(d.getTime())) return '—'
  return new Intl.DateTimeFormat(locale === 'fr' ? 'fr-TN' : 'ar-TN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    numberingSystem: 'latn',
  }).format(d)
}

/** Date + heure (journal d'audit, horodatages techniques). */
export function formatDateTime(value: Date | string | null | undefined, locale: Locale = 'fr'): string {
  if (!value) return '—'
  const d = typeof value === 'string' ? new Date(value) : value
  if (Number.isNaN(d.getTime())) return '—'
  return new Intl.DateTimeFormat(locale === 'fr' ? 'fr-TN' : 'ar-TN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    numberingSystem: 'latn',
  }).format(d)
}

/** Arrondit un montant au millime (3 décimales). */
export function roundAmount(value: number): number {
  return Math.round((value + Number.EPSILON) * 1000) / 1000
}
