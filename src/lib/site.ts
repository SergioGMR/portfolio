import type { Language } from './language-client'
import { PROJECTS, type Project } from './professional-profile'

export const SITE_URL = 'https://sgmr.dev'
export const CASE_STUDY_IDS = PROJECTS.map(({ id }) => id)

/** Last change of the home page itself, apart from the projects it lists. */
const HOME_UPDATED_AT = '2026-12-31'
/** Last legal-text change; later commits only restyled the terms pages. */
const TERMS_UPDATED_AT = '2026-10-11'

/** The home lists every project, so it changes whenever one of them does. */
export function latestHomeDate(
  projects: readonly Pick<Project, 'updatedAt'>[],
): string {
  return projects.reduce<string>(
    (latest, { updatedAt }) => (updatedAt > latest ? updatedAt : latest),
    HOME_UPDATED_AT,
  )
}

const homeUpdatedAt = latestHomeDate(PROJECTS)

/**
 * Every indexable page with its last significant change (`YYYY-MM-DD`), in
 * sitemap order. Project pages come from the profile records: a new record adds
 * both locales, dated by its `updatedAt`, which also moves the home date.
 * Only the home and terms dates are edited here.
 */
const PAGES = [
  ['/', homeUpdatedAt],
  ['/en', homeUpdatedAt],
  ['/acezone/tos', TERMS_UPDATED_AT],
  ['/en/acezone/tos', TERMS_UPDATED_AT],
  ['/wattly/tos', TERMS_UPDATED_AT],
  ['/en/wattly/tos', TERMS_UPDATED_AT],
  ...PROJECTS.flatMap(({ id, updatedAt }) =>
    ([`/proyectos/${id}`, `/en/projects/${id}`] as const).map(
      (path) => [path, updatedAt] as const,
    ),
  ),
] as const

export type IndexablePath = (typeof PAGES)[number][0]

export const INDEXABLE_PATHS: readonly IndexablePath[] = PAGES.map(
  ([path]) => path,
)

// `fromEntries` widens keys to `string`; paths and dates come from the same list.
export const PAGE_LAST_MODIFIED = Object.fromEntries(PAGES) as Record<
  IndexablePath,
  string
>

export function getLanguage(path: string): Language {
  return path === '/en' || path.startsWith('/en/') ? 'en' : 'es'
}

export function getAlternatePaths(path: string): Record<Language, string> {
  const normalized = path.replace(/\/+$/, '') || '/'
  const spanish =
    normalized === '/en'
      ? '/'
      : normalized
          .replace(/^\/en(?=\/)/, '')
          .replace(/^\/projects\//, '/proyectos/')
  const english =
    spanish === '/'
      ? '/en'
      : `/en${spanish.replace(/^\/proyectos\//, '/projects/')}`
  return { es: spanish, en: english }
}

export function createSitemapXml(site: string | URL = SITE_URL): string {
  const urls = INDEXABLE_PATHS.map((path) => {
    const location = new URL(path, site).toString()
    return `  <url><loc>${location}</loc><lastmod>${PAGE_LAST_MODIFIED[path]}</lastmod></url>`
  }).join('\n')

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>`
}
