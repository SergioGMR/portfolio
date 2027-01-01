import type { Language } from './language-client'

// A fixed table, not Intl: month abbreviations change between ICU versions
// ("dic." or "dic", "Sep" or "Sept"), and the build must not depend on that.
const MONTHS: Record<Language, readonly string[]> = {
  es: 'ene feb mar abr may jun jul ago sep oct nov dic'.split(' '),
  en: 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' '),
}

export const ONGOING_LABEL: Record<Language, string> = {
  es: 'Actualidad',
  en: 'Present',
}

/**
 * Month and year of a `YYYY-MM-DD` calendar date, read as written: no time zone
 * is involved, so it is the UTC month on any build machine.
 */
export function monthYear(
  date: string,
  language: Language,
): { datetime: string; label: string } {
  const [, year, month] = /^(\d{4})-(\d{2})-\d{2}$/.exec(date) ?? []
  const name = MONTHS[language][Number(month) - 1]
  if (!name) throw new Error(`Not a calendar date: ${date}`)
  return { datetime: `${year}-${month}`, label: `${name} ${year}` }
}
