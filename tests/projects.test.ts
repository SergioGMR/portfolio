import { describe, expect, test } from 'bun:test'
import { statSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

import sharp from 'sharp'
import { PROFESSIONAL_PROFILE } from '../src/lib/professional-profile'

const root = join(import.meta.dirname, '..')
const projectsSource = await readFile(
  join(root, 'src/components/sections/ProjectsSection.astro'),
  'utf8',
)

/** Projects with no linked experience: the two newest and the former showcases. */
const independentIds = [
  'rick-y-mau',
  'calima',
  'wattly',
  'tvradar',
  'duellum',
  'uploadimg',
  'uploadimg-desktop',
]
const projectById = (id: string) =>
  PROFESSIONAL_PROFILE.projects.find((project) => project.id === id)!

describe('portfolio projects', () => {
  test('keeps the ten projects in order, all as bilingual case studies', () => {
    expect(PROFESSIONAL_PROFILE.projects.map(({ id }) => id)).toEqual([
      'rick-y-mau',
      'calima',
      'jauntjar',
      'todo-lux',
      'basuraleza',
      'wattly',
      'tvradar',
      'duellum',
      'uploadimg',
      'uploadimg-desktop',
    ])
    expect(
      PROFESSIONAL_PROFILE.projects.every(({ kind }) => kind === 'case-study'),
    ).toBe(true)

    for (const id of independentIds) {
      const project = projectById(id)
      expect(project.title.es).toBeTruthy()
      expect(project.title.en).toBeTruthy()
      expect(project.summary.es).toBeTruthy()
      expect(project.summary.en).toBeTruthy()
      expect(project.experienceIds).toEqual([])
      expect('category' in project).toBe(false)
      expect(project.technologies.length).toBeGreaterThan(0)
      expect(project.tasks.es.length).toBeGreaterThan(0)
      expect(project.responsibility.es).toBeTruthy()
      expect(project.result.es).toBeTruthy()
    }
  })

  test('removes Solutec from public data while preserving Tecandu evidence', () => {
    expect(JSON.stringify(PROFESSIONAL_PROFILE)).not.toMatch(/solutec/i)
    expect(projectsSource).not.toMatch(/solutec/i)
    const tecandu = PROFESSIONAL_PROFILE.experiences.find(
      ({ id }) => id === 'tecandu',
    )
    expect(tecandu).toBeDefined()
    expect(tecandu?.evidenceUrl).toBeUndefined()
    expect(tecandu?.technologies).toEqual([
      'Laravel',
      'Laravel Sanctum',
      'GitHub Actions',
      'Plesk',
    ])
    expect(tecandu?.responsibilities).toEqual({
      es: [
        'Adaptación de tecnologías a los nuevos tiempos',
        'Coordinación del equipo de desarrollo y del equipo DevOps',
        'Estudio y rediseño de la base de datos para transferir datos sin pérdida de información o funcionalidades',
        'Desarrollo de una nueva versión v3 de la API utilizando Laravel Sanctum',
        'Planificación de las pruebas faltantes y su implementación',
        'Desarrollo de CI/CD con GitHub Actions y Plesk',
      ],
      en: [
        'Adapting technologies to current needs',
        'Coordination of the development team and the DevOps team',
        'Study and redesign of the database to transfer data without losing information or functionality',
        'Development of a new v3 API version using Laravel Sanctum',
        'Planning and implementation of missing tests',
        'CI/CD development with GitHub Actions and Plesk',
      ],
    })
    expect(tecandu?.outcomes).toEqual({
      es: [
        'API v3 desarrollada con Laravel Sanctum',
        'Pruebas pendientes planificadas e implementadas',
        'CI/CD desarrollado con GitHub Actions y Plesk',
      ],
      en: [
        'v3 API developed with Laravel Sanctum',
        'Missing tests planned and implemented',
        'CI/CD developed with GitHub Actions and Plesk',
      ],
    })
    for (const id of ['technical-coordination', 'delivery-and-testing']) {
      const capability = PROFESSIONAL_PROFILE.capabilities.find(
        (capability) => capability.id === id,
      )
      expect(capability?.evidenceIds).toContain('tecandu')
    }
  })

  test('uses unique IDs and the verified public destinations', () => {
    const projects = PROFESSIONAL_PROFILE.projects
    const ids = projects.map(({ id }) => id)
    const urls = independentIds.map((id) => projectById(id).evidenceUrl)

    expect(new Set(ids).size).toBe(projects.length)
    expect(urls).toEqual([
      'https://rickymau.com/',
      'https://calima.sgmr.dev/',
      'https://wattly-alpha.vercel.app/',
      'https://tvradar.sgmr.es/',
      'https://duellum.vercel.app/',
      'https://uploadimg.vercel.app/',
      'https://github.com/SergioGMR/uploadimg-desktop/releases',
    ])
  })

  test('renders one safe responsive loop of numbered rows', () => {
    expect(projectsSource).toContain('projects.map')
    expect(projectsSource).not.toContain('showcase')
    expect(projectsSource).not.toContain('_blank')
    expect(projectsSource).not.toContain('project.evidenceUrl')
    // Rows, not cards: one decorative arrow instead of a "Read case" label,
    // and at most four technologies as plain text.
    expect(projectsSource).toContain('data-row-arrow')
    expect(projectsSource).toContain('→')
    expect(projectsSource).toContain('alt=""')
    expect(projectsSource).toContain("join('\\u00a0· ')")
    expect(projectsSource).not.toContain('Leer caso')
    expect(projectsSource).not.toContain('Read case')
    expect(projectsSource).toContain('project.technologies.slice(0, 4)')
    expect(projectsSource).not.toContain('tech-tag')
    expect(projectsSource).not.toContain('sm:grid-cols-2')

    for (const asset of [
      'todo-lux.avif',
      'basuraleza.avif',
      'jauntjar.avif',
      'wattly.webp',
      'tvradar.webp',
      'duellum.webp',
      'uploadimg.webp',
      'uploadimg-desktop.webp',
      'rick-y-mau.webp',
      'calima.webp',
    ]) {
      expect(projectsSource).toContain(asset)
    }
  })

  test('stores each genuine screenshot at the card aspect ratio', async () => {
    for (const [asset, width, height] of [
      ['wattly.webp', 900, 480],
      ['tvradar.webp', 900, 480],
      ['duellum.webp', 900, 480],
      ['uploadimg.webp', 900, 480],
      ['uploadimg-desktop.webp', 900, 480],
      // Large enough to be downscaled, never enlarged, inside the social card.
      ['rick-y-mau.webp', 1200, 640],
      ['calima.webp', 1200, 640],
    ] as const) {
      const path = join(root, 'src/assets/projects', asset)
      const metadata = await sharp(path).metadata()

      expect(metadata.width).toBe(width)
      expect(metadata.height).toBe(height)
      expect(statSync(path).size).toBeGreaterThan(5_000)
    }
  })
})
