import { describe, expect, test } from 'bun:test'
import { readFile } from 'node:fs/promises'

import { PROFESSIONAL_PROFILE } from '../src/lib/professional-profile'

describe('main integration project case studies', () => {
  test('leads with the two newest case studies, then the original three and the five former showcases', () => {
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

    for (const project of PROFESSIONAL_PROFILE.projects) {
      expect(project.kind).toBe('case-study')
      expect(project.imageKey).toBe(project.id)
      expect(project.evidenceUrl).toMatch(/^https:\/\//)
    }
    for (const id of [
      'rick-y-mau',
      'calima',
      'wattly',
      'tvradar',
      'duellum',
      'uploadimg',
      'uploadimg-desktop',
    ]) {
      const project = PROFESSIONAL_PROFILE.projects.find(
        (candidate) => candidate.id === id,
      )!
      expect(project.experienceIds).toEqual([])
    }
  })

  test('renders every card from the genuine project captures and links it to its case', async () => {
    const source = await readFile(
      new URL(
        '../src/components/sections/ProjectsSection.astro',
        import.meta.url,
      ),
      'utf8',
    )

    expect(source).not.toContain('showcase')

    for (const asset of [
      'wattly.webp',
      'tvradar.webp',
      'duellum.webp',
      'uploadimg.webp',
      'uploadimg-desktop.webp',
      'rick-y-mau.webp',
      'calima.webp',
    ]) {
      expect(source).toContain(asset)
    }
  })

  test('shows the same project images on each case-study page', async () => {
    const source = await readFile(
      new URL('../src/components/pages/CaseStudyPage.astro', import.meta.url),
      'utf8',
    )

    for (const asset of [
      'wattly.webp',
      'tvradar.webp',
      'duellum.webp',
      'uploadimg.webp',
      'uploadimg-desktop.webp',
      'rick-y-mau.webp',
      'calima.webp',
    ]) {
      expect(source).toContain(`@/assets/projects/${asset}`)
    }
    // Social cards are picked up by project id: no hand-made map to forget.
    expect(source).toContain('import.meta.glob<ImageMetadata>(')
    expect(source).toContain("'../../assets/social/*.png'")
    expect(source).not.toMatch(/from '@\/assets\/social\//)
  })
})
