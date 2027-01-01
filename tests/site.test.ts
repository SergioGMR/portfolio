import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { describe, expect, test } from 'bun:test'

const root = join(import.meta.dirname, '..')
const readProjectFile = (path: string) => readFileSync(join(root, path), 'utf8')

describe('production site discovery', () => {
  test('uses one production origin in Astro configuration', () => {
    const config = readProjectFile('astro.config.ts')

    expect(config).toMatch(/from ['"]\.\/src\/lib\/site['"]/)
    expect(config).toMatch(/site:\s*SITE_URL/)
    expect(config).not.toContain('process.env.CI')
    expect(config).not.toContain('localhost')
  })

  test('redirects the legacy 2024 CV aliases permanently to the canonical PDFs', () => {
    const config = readProjectFile('astro.config.ts')

    for (const locale of ['es', 'en']) {
      expect(config).toMatch(
        new RegExp(
          `'/sergio-morales-2024-${locale}\\.pdf':\\s*\\{\\s*status:\\s*301,\\s*destination:\\s*'/sergio-morales-${locale}\\.pdf'`,
        ),
      )
    }
  })

  test('renders only the real indexable routes with real per-page modification dates', async () => {
    const { INDEXABLE_PATHS, PAGE_LAST_MODIFIED, SITE_URL, createSitemapXml } =
      await import('../src/lib/site')
    const xml = createSitemapXml(SITE_URL)

    expect(SITE_URL).toBe('https://sgmr.dev')
    expect(INDEXABLE_PATHS).toHaveLength(26)
    expect(INDEXABLE_PATHS).toContain('/en')
    expect(INDEXABLE_PATHS).toContain('/en/acezone/tos')
    expect(INDEXABLE_PATHS).toContain('/proyectos/jauntjar')
    expect(INDEXABLE_PATHS).toContain('/en/projects/basuraleza')
    for (const id of [
      'rick-y-mau',
      'calima',
      'wattly',
      'tvradar',
      'duellum',
      'uploadimg',
      'uploadimg-desktop',
    ] as const) {
      expect(INDEXABLE_PATHS).toContain(`/proyectos/${id}`)
      expect(INDEXABLE_PATHS).toContain(`/en/projects/${id}`)
    }
    expect(INDEXABLE_PATHS).not.toContain('/proyectos/solutec')
    expect(INDEXABLE_PATHS).not.toContain('/en/projects/solutec')
    expect(xml).not.toMatch(/solutec/i)
    expect(
      Array.from(xml.matchAll(/<loc>(.*?)<\/loc>/g), (match) => match[1]),
    ).toEqual(INDEXABLE_PATHS.map((path) => `https://sgmr.dev${path}`))
    expect(xml.match(/<url>/g)).toHaveLength(INDEXABLE_PATHS.length)
    expect(xml).toContain('<loc>https://sgmr.dev/</loc>')
    expect(xml).toContain('<loc>https://sgmr.dev/acezone/tos</loc>')
    expect(xml).toContain('<loc>https://sgmr.dev/wattly/tos</loc>')
    expect(xml).not.toContain('/work')
    expect(xml).not.toContain('<changefreq>')
    expect(xml).not.toContain('<priority>')
    expect(
      Array.from(
        xml.matchAll(/<url><loc>(.*?)<\/loc><lastmod>(.*?)<\/lastmod><\/url>/g),
        (match) => [match[1], match[2]],
      ),
    ).toEqual(
      INDEXABLE_PATHS.map((path) => [
        `https://sgmr.dev${path}`,
        PAGE_LAST_MODIFIED[path],
      ]),
    )

    const endpoint = readProjectFile('src/pages/sitemap.xml.ts')
    expect(endpoint).toMatch(/from ['"]\.\.\/lib\/site['"]/)
    expect(endpoint).toContain('createSitemapXml(site ?? SITE_URL)')
  })

  test('keeps a real YYYY-MM-DD modification date for exactly the indexable paths', async () => {
    const { INDEXABLE_PATHS, PAGE_LAST_MODIFIED } =
      await import('../src/lib/site')

    expect(Object.keys(PAGE_LAST_MODIFIED).sort()).toEqual(
      [...INDEXABLE_PATHS].sort(),
    )
    for (const date of Object.values(PAGE_LAST_MODIFIED)) {
      expect(date).toMatch(/^\d{4}-\d{2}-\d{2}$/)
      expect(Number.isNaN(Date.parse(`${date}T00:00:00Z`))).toBe(false)
      expect(new Date(`${date}T00:00:00Z`).toISOString().slice(0, 10)).toBe(
        date,
      )
      expect(Date.parse(`${date}T00:00:00Z`)).toBeLessThanOrEqual(Date.now())
    }
  })

  test('derives ids, paths and project dates from the profile records', async () => {
    const { CASE_STUDY_IDS, INDEXABLE_PATHS, PAGE_LAST_MODIFIED } =
      await import('../src/lib/site')
    const { PROFESSIONAL_PROFILE } =
      await import('../src/lib/professional-profile')
    const { projects } = PROFESSIONAL_PROFILE

    expect([...CASE_STUDY_IDS] as string[]).toEqual(
      projects.map(({ id }) => id),
    )
    expect(INDEXABLE_PATHS.slice(6) as string[]).toEqual(
      projects.flatMap(({ id }) => [`/proyectos/${id}`, `/en/projects/${id}`]),
    )
    const dates: Record<string, string> = PAGE_LAST_MODIFIED
    for (const { id, updatedAt } of projects) {
      expect(dates[`/proyectos/${id}`]).toBe(updatedAt)
      expect(dates[`/en/projects/${id}`]).toBe(updatedAt)
    }
  })

  test('dates the home with its newest change, its own or a project’s', async () => {
    const { PAGE_LAST_MODIFIED, latestHomeDate } =
      await import('../src/lib/site')
    const { PROFESSIONAL_PROFILE } =
      await import('../src/lib/professional-profile')

    expect(latestHomeDate([])).toBe('2027-01-01')
    expect(
      latestHomeDate([
        { updatedAt: '2026-12-24' },
        { updatedAt: '2026-12-31' },
      ]),
    ).toBe('2027-01-01')
    expect(
      latestHomeDate([
        { updatedAt: '2026-12-01' },
        { updatedAt: '2027-01-02' },
        { updatedAt: '2026-11-30' },
      ]),
    ).toBe('2027-01-02')
    for (const path of ['/', '/en'] as const) {
      expect(PAGE_LAST_MODIFIED[path]).toBe(
        latestHomeDate(PROFESSIONAL_PROFILE.projects),
      )
    }
  })

  test('keeps indexable paths as literals, so a typo fails type checking', async () => {
    const { PAGE_LAST_MODIFIED } = await import('../src/lib/site')
    type Path = import('../src/lib/site').IndexablePath
    const known: Path = '/en/projects/wattly'
    // @ts-expect-error a path without a profile record must not type-check
    const typo: Path = '/proyectos/watly'

    expect(PAGE_LAST_MODIFIED[known]).toBeDefined()
    expect(PAGE_LAST_MODIFIED[typo]).toBeUndefined()
  })

  test('dates each page with its last significant content change', async () => {
    const { PAGE_LAST_MODIFIED } = await import('../src/lib/site')

    for (const path of ['/', '/en'] as const) {
      expect(PAGE_LAST_MODIFIED[path]).toBe('2027-01-01')
    }
    for (const path of [
      '/proyectos/rick-y-mau',
      '/en/projects/rick-y-mau',
    ] as const) {
      expect(PAGE_LAST_MODIFIED[path]).toBe('2026-12-31')
    }
    for (const path of [
      '/proyectos/calima',
      '/en/projects/calima',
      '/proyectos/jauntjar',
      '/en/projects/jauntjar',
      '/proyectos/todo-lux',
      '/en/projects/todo-lux',
      '/proyectos/basuraleza',
      '/en/projects/basuraleza',
      '/proyectos/wattly',
      '/en/projects/wattly',
      '/proyectos/tvradar',
      '/en/projects/tvradar',
      '/proyectos/duellum',
      '/en/projects/duellum',
      '/proyectos/uploadimg',
      '/en/projects/uploadimg',
      '/proyectos/uploadimg-desktop',
      '/en/projects/uploadimg-desktop',
    ] as const) {
      expect(PAGE_LAST_MODIFIED[path]).toBe('2026-12-24')
    }
    for (const path of [
      '/acezone/tos',
      '/en/acezone/tos',
      '/wattly/tos',
      '/en/wattly/tos',
    ] as const) {
      expect(PAGE_LAST_MODIFIED[path]).toBe('2026-10-11')
    }
  })
})
