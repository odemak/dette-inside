export type Locale = 'fr' | 'en'

const thousandsSeparators: Record<Locale, string> = { fr: '.', en: ',' }

const dateLocales: Record<Locale, string> = { fr: 'fr-FR', en: 'en-GB' }

/** Formats an ISO date as a day, month and year: "1 décembre 2026" (fr). */
export function formatDate(isoDate: string, locale: Locale): string {
  return new Intl.DateTimeFormat(dateLocales[locale], {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(isoDate))
}

/** French agreement: singular up to 1, plural from 2 ("1 tour", "0 tour", "2 tours"). */
export function plural(count: number, one: string, many: string): string {
  return Math.abs(count) < 2 ? one : many
}

/** Formats an integer with the locale's thousands separator: 3.600 (fr), 3,600 (en). */
export function formatInteger(value: number, locale: Locale): string {
  const sign = value < 0 ? '-' : ''
  const digits = Math.trunc(Math.abs(value)).toString()
  return sign + digits.replace(/\B(?=(\d{3})+(?!\d))/g, thousandsSeparators[locale])
}
