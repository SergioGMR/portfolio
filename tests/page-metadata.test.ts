import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { LINKS } from '../src/lib/constants'
import { PROFESSIONAL_PROFILE } from '../src/lib/professional-profile'
import { projectLead } from '../src/lib/project-text'
import {
  INDEXABLE_PATHS,
  PAGE_LAST_MODIFIED,
  getAlternatePaths,
} from '../src/lib/site'
import {
  PAGE_METADATA,
  PERSON_ID,
  createCaseStudyMetadata,
  createPerson,
} from '../src/lib/page-metadata'

const caseStudies = PROFESSIONAL_PROFILE.projects.filter(
  (project) => project.kind === 'case-study',
)
const languages = ['es', 'en'] as const

function pngSize(path: string) {
  const bytes = readFileSync(new URL(path, import.meta.url))
  expect(bytes.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a')
  expect(bytes.subarray(12, 16).toString('ascii')).toBe('IHDR')
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) }
}

describe('person entity', () => {
  test('describes one localized, factual person with a stable identity', () => {
    for (const language of languages) {
      const person = createPerson(language)
      expect(person['@type']).toBe('Person')
      expect(person['@id']).toBe(PERSON_ID)
      expect(PERSON_ID).toBe('https://sgmr.dev/#person')
      expect(person.name).toBe('Sergio Morales Rodríguez')
      expect(person.alternateName).toBe('SergioGMR')
      expect(person.url).toBe('https://sgmr.dev/')
      expect(person.jobTitle).toBe('Tech Lead Full Stack')
      expect(person.image).toBe('https://sgmr.dev/sergio-morales-avatar.png')
      expect(person.homeLocation).toEqual({
        '@type': 'Place',
        name: 'Las Palmas de Gran Canaria',
        address: {
          '@type': 'PostalAddress',
          addressLocality: 'Las Palmas de Gran Canaria',
          addressCountry: 'ES',
        },
      })
      expect(person.knowsLanguage).toEqual(['es', 'en'])
      expect(person.alumniOf).toEqual({
        '@type': 'EducationalOrganization',
        name: PROFESSIONAL_PROFILE.education[0]!.institution[language],
      })
      expect(person.alumniOf.name).toBe('I.E.S. El Rincón')
      expect(person.sameAs).toEqual([
        PROFESSIONAL_PROFILE.links.github,
        PROFESSIONAL_PROFILE.links.linkedin,
        PROFESSIONAL_PROFILE.links.twitter,
        LINKS.manfred,
      ])
      expect(JSON.stringify(person)).not.toMatch(/mailto|@icloud|email/i)
    }
  })
  test('describes the person in the page language using existing profile wording', () => {
    expect(createPerson('es').description).toBe(
      'Tech Lead Full Stack en Las Palmas de Gran Canaria. Desarrolla aplicaciones web y APIs con Laravel y tiene experiencia coordinando equipos de desarrollo y DevOps.',
    )
    expect(createPerson('en').description).toBe(
      'Full Stack Tech Lead based in Las Palmas de Gran Canaria. Develops web applications and APIs with Laravel and has experience coordinating development and DevOps teams.',
    )
  })
  test('knows about the deduplicated capability technologies in profile order', () => {
    const expected = [
      ...new Set(
        PROFESSIONAL_PROFILE.capabilities.flatMap(
          (capability) => capability.technologies,
        ),
      ),
    ]
    for (const language of languages) {
      expect(createPerson(language).knowsAbout).toEqual(expected)
    }
    for (const technology of [
      'Tech leadership',
      'Development coordination',
      'DevOps coordination',
    ]) {
      expect(expected).toContain(technology)
    }
    expect(expected[0]).toBe('Laravel')
    expect(new Set(expected).size).toBe(expected.length)
  })
  test('is embedded in full on the home, case-study and terms pages', () => {
    for (const language of languages) {
      const person = createPerson(language)
      expect(PAGE_METADATA.home[language].schema.mainEntity).toEqual(person)
      // The home page embeds the person once, as mainEntity; author references it.
      expect(PAGE_METADATA.home[language].schema.author).toEqual({
        '@id': PERSON_ID,
      })
      for (const app of ['acezone', 'wattly'] as const) {
        expect(PAGE_METADATA[app][language].schema?.author).toEqual(person)
      }
      for (const project of caseStudies) {
        const schema = createCaseStudyMetadata(project)[language].schema!
        expect(schema.author).toEqual(person)
        expect((schema.mainEntity as Record<string, unknown>).creator).toEqual({
          '@id': PERSON_ID,
        })
      }
    }
  })
})

describe('page schema dates and site', () => {
  test('every page schema carries the last-modified date of its own path', () => {
    for (const language of languages) {
      expect(PAGE_METADATA.home[language].schema.dateModified).toBe(
        PAGE_LAST_MODIFIED[language === 'es' ? '/' : '/en'],
      )
      expect(PAGE_METADATA.home[language].schema.dateModified).toBe(
        '2027-01-01',
      )
      for (const [app, path] of [
        ['acezone', '/acezone/tos'],
        ['wattly', '/wattly/tos'],
      ] as const) {
        expect(PAGE_METADATA[app][language].schema?.dateModified).toBe(
          PAGE_LAST_MODIFIED[getAlternatePaths(path)[language] as '/'],
        )
      }
      for (const project of caseStudies) {
        expect(
          createCaseStudyMetadata(project)[language].schema?.dateModified,
        ).toBe(
          PAGE_LAST_MODIFIED[
            getAlternatePaths(`/proyectos/${project.id}`)[language] as '/'
          ],
        )
      }
    }
  })
  test('home profile belongs to the website published by the person', () => {
    for (const language of languages) {
      expect(PAGE_METADATA.home[language].schema.isPartOf).toEqual({
        '@type': 'WebSite',
        '@id': 'https://sgmr.dev/#website',
        url: 'https://sgmr.dev/',
        name: 'Sergio Morales Rodríguez',
        alternateName: 'SergioGMR',
        inLanguage: ['es', 'en'],
        publisher: { '@id': PERSON_ID },
      })
    }
  })
  test('keeps every schema a single object without a graph', () => {
    for (const language of languages) {
      expect(Object.keys(PAGE_METADATA.home[language].schema)).not.toContain(
        '@graph',
      )
    }
  })
})

describe('case-study titles', () => {
  const expectedFocus = {
    'rick-y-mau': ['Desarrollo con Laravel', 'Laravel development'],
    calima: ['Juego web con Astro', 'Astro web game'],
    jauntjar: ['Desarrollo con Laravel', 'Laravel development'],
    'todo-lux': ['Desarrollo con Laravel', 'Laravel development'],
    basuraleza: ['Desarrollo con Laravel', 'Laravel development'],
    tvradar: ['Desarrollo con Laravel', 'Laravel development'],
    wattly: ['Aplicación web con Astro', 'Astro web application'],
    duellum: ['Aplicación web con React', 'React web application'],
    uploadimg: ['Servicio web con Astro', 'Astro web service'],
    'uploadimg-desktop': ['App para macOS', 'macOS app'],
  } as const

  test('keeps every case-study title short enough to avoid truncation', () => {
    for (const project of caseStudies) {
      for (const language of languages) {
        expect(
          createCaseStudyMetadata(project)[language].title.length,
        ).toBeLessThanOrEqual(65)
      }
    }
  })

  test('covers all ten case studies', () => {
    expect(caseStudies.map(({ id }) => id).sort()).toEqual(
      Object.keys(expectedFocus).sort(),
    )
  })

  test('names the real stack of each project instead of a fixed one', () => {
    for (const project of caseStudies) {
      const [es, en] = expectedFocus[project.id as keyof typeof expectedFocus]
      expect(project.titleFocus).toEqual({ es, en })
      expect(createCaseStudyMetadata(project).es.title).toBe(
        `${project.title.es} — ${es} | Sergio Morales Rodríguez`,
      )
      expect(createCaseStudyMetadata(project).en.title).toBe(
        `${project.title.en} — ${en} | Sergio Morales Rodríguez`,
      )
    }
  })

  test('does not claim Laravel for projects that do not use it', () => {
    for (const project of caseStudies) {
      if (
        [
          'calima',
          'wattly',
          'duellum',
          'uploadimg',
          'uploadimg-desktop',
        ].includes(project.id)
      ) {
        for (const language of languages)
          expect(
            createCaseStudyMetadata(project)[language].title,
          ).not.toContain('Laravel')
      }
    }
  })
})

describe('social card text', () => {
  test('says who and what the home card shows, on home and terms pages', () => {
    for (const page of [
      PAGE_METADATA.home,
      PAGE_METADATA.acezone,
      PAGE_METADATA.wattly,
    ]) {
      expect(page.es.imageAlt).toBe(
        'Sergio Morales Rodríguez, Tech Lead Full Stack. Arquitectura y desarrollo web con Laravel.',
      )
      expect(page.en.imageAlt).toBe(
        'Sergio Morales Rodríguez, Full Stack Tech Lead. Web architecture and development with Laravel.',
      )
    }
  })

  test('describes the project card in the page language', () => {
    for (const project of caseStudies) {
      expect(createCaseStudyMetadata(project).es.imageAlt).toBe(
        `${project.title.es}, proyecto de Sergio Morales Rodríguez, con una captura de su interfaz`,
      )
      expect(createCaseStudyMetadata(project).en.imageAlt).toBe(
        `${project.title.en}, a project by Sergio Morales Rodríguez, with a screenshot of its interface`,
      )
    }
  })
})

describe('published identity images', () => {
  test('the person avatar is a 500x500 PNG', () => {
    expect(pngSize('../public/sergio-morales-avatar.png')).toEqual({
      width: 500,
      height: 500,
    })
  })
  test('the icon set has the declared formats and sizes', () => {
    expect(pngSize('../public/favicon-96x96.png')).toEqual({
      width: 96,
      height: 96,
    })
    expect(pngSize('../public/apple-touch-icon.png')).toEqual({
      width: 180,
      height: 180,
    })
    const ico = readFileSync(new URL('../public/favicon.ico', import.meta.url))
    expect(ico.readUInt16LE(0)).toBe(0)
    expect(ico.readUInt16LE(2)).toBe(1)
    expect(ico.readUInt16LE(4)).toBe(1)
    expect([ico[6], ico[7]]).toEqual([32, 32])
    const size = ico.readUInt32LE(14)
    const offset = ico.readUInt32LE(18)
    expect(offset + size).toBe(ico.length)
    expect(ico.subarray(offset, offset + 8).toString('hex')).toBe(
      '89504e470d0a1a0a',
    )
    expect(ico.readUInt32BE(offset + 16)).toBe(32)
    expect(ico.readUInt32BE(offset + 20)).toBe(32)
  })
})

describe('page identity', () => {
  test('home describes a profile with a stable canonical person across languages', () => {
    for (const language of ['es', 'en'] as const) {
      const schema = PAGE_METADATA.home[language].schema
      expect(schema['@type']).toBe('ProfilePage')
      expect(schema.inLanguage).toBe(language)
      expect(schema.url).toBe(
        language === 'es' ? 'https://sgmr.dev/' : 'https://sgmr.dev/en',
      )
      expect(schema.mainEntity['@id']).toBe('https://sgmr.dev/#person')
      expect(schema.mainEntity.url).toBe('https://sgmr.dev/')
    }
  })
  test('terms describe the legal page with the stable author, never a website', () => {
    for (const app of ['acezone', 'wattly'] as const) {
      for (const language of ['es', 'en'] as const) {
        const schema = PAGE_METADATA[app][language].schema
        if (!schema) throw new Error('Missing legal page schema')
        expect(schema['@type']).toBe('WebPage')
        expect(schema.url).toBe(
          `https://sgmr.dev${language === 'en' ? '/en' : ''}/${app}/tos`,
        )
        expect((schema.author as Record<string, unknown>)['@id']).toBe(
          'https://sgmr.dev/#person',
        )
      }
    }
  })
})

describe('visible case-study breadcrumb identity', () => {
  test('describes the visible projects section and current case in both languages', () => {
    for (const project of PROFESSIONAL_PROFILE.projects) {
      if (project.kind !== 'case-study') continue
      for (const language of ['es', 'en'] as const) {
        const metadata = createCaseStudyMetadata(project)[language]
        expect(metadata.schema?.breadcrumb).toEqual({
          '@type': 'BreadcrumbList',
          itemListElement: [
            {
              '@type': 'ListItem',
              position: 1,
              name: language === 'es' ? 'Proyectos' : 'Projects',
              item: `https://sgmr.dev${language === 'es' ? '/' : '/en'}#proyectos`,
            },
            {
              '@type': 'ListItem',
              position: 2,
              name: project.title[language],
              item: new URL(
                getAlternatePaths(`/proyectos/${project.id}`)[language],
                'https://sgmr.dev',
              ).toString(),
            },
          ],
        })
      }
    }
  })
})

describe('case-study answer text and project entity', () => {
  const byId = (id: string) => caseStudies.find((project) => project.id === id)!
  const image = 'https://sgmr.dev/_astro/card.test1234.webp'
  const entity = (id: string, language: 'es' | 'en', card?: string) =>
    createCaseStudyMetadata(byId(id), card)[language].schema!
      .mainEntity as Record<string, unknown>

  test('describes each page with exactly its visible lead', () => {
    expect(createCaseStudyMetadata(byId('calima')).es.description).toBe(
      'Calima es un juego gratis de lógica y misterio para el navegador. Ocho casos, uno por isla canaria, que se resuelven razonando, sin adivinar.',
    )
    expect(createCaseStudyMetadata(byId('wattly')).en.description).toBe(
      'Wattly is a website for electricity prices. Compare the price of every hour in Spain and find the cheapest ones to run your appliances.',
    )
    for (const project of caseStudies) {
      for (const language of languages) {
        const { description, schema } =
          createCaseStudyMetadata(project)[language]
        expect(description).toBe(projectLead(project, language))
        expect(schema!.description).toBe(description)
      }
    }
  })

  test('names the public project with its page identity, card and technologies', () => {
    expect(entity('wattly', 'es', image)).toEqual({
      '@type': 'CreativeWork',
      '@id': 'https://sgmr.dev/proyectos/wattly#project',
      name: 'Wattly',
      description: projectLead(byId('wattly'), 'es'),
      inLanguage: 'es',
      creator: { '@id': PERSON_ID },
      url: byId('wattly').evidenceUrl,
      image,
      keywords: byId('wattly').technologies,
    })
    expect(entity('wattly', 'en', image)).toMatchObject({
      '@id': 'https://sgmr.dev/en/projects/wattly#project',
      inLanguage: 'en',
    })
  })

  test('describes Calima as a Spanish browser video game in both locales', () => {
    for (const language of languages) {
      expect(entity('calima', language, image)).toMatchObject({
        '@type': 'VideoGame',
        gamePlatform: 'Web browser',
        playMode: 'https://schema.org/SinglePlayer',
        inLanguage: 'es',
        url: 'https://calima.sgmr.dev/',
      })
    }
    for (const project of caseStudies.filter(({ id }) => id !== 'calima')) {
      const mainEntity = entity(project.id, 'en')
      expect(mainEntity['@type']).toBe('CreativeWork')
      expect(mainEntity).not.toHaveProperty('gamePlatform')
      expect(mainEntity).not.toHaveProperty('playMode')
    }
  })

  test('leaves the image out when none is given', () => {
    for (const project of caseStudies)
      expect(entity(project.id, 'es')).not.toHaveProperty('image')
  })

  test('keeps one schema object per page, with no graph, ratings or offers', () => {
    for (const project of caseStudies) {
      for (const language of languages) {
        const schema = JSON.stringify(
          createCaseStudyMetadata(project, image)[language].schema,
        )
        expect(schema).not.toMatch(
          /"@graph"|SoftwareApplication|aggregateRating|"review"|"offers"|FAQPage/,
        )
      }
    }
  })
})

describe('page descriptions', () => {
  test('say what each terms page covers', () => {
    for (const language of languages) {
      for (const app of ['acezone', 'wattly'] as const) {
        const { description, schema } = PAGE_METADATA[app][language]
        expect(description).toBe(TERMS_DESCRIPTIONS[app][language])
        expect(schema!.description).toBe(description)
      }
    }
  })

  test('stay between 110 and 160 characters on every indexable page', () => {
    const entries = [
      ...Object.values(PAGE_METADATA).flatMap(Object.values),
      ...caseStudies.flatMap((project) =>
        Object.values(createCaseStudyMetadata(project)),
      ),
    ]
    expect(entries).toHaveLength(INDEXABLE_PATHS.length)
    for (const { description } of entries) {
      expect(description.length, description).toBeGreaterThanOrEqual(110)
      expect(description.length, description).toBeLessThanOrEqual(160)
    }
  })
})

const TERMS_DESCRIPTIONS = {
  acezone: {
    es: 'Términos de Servicio de AceZone, una aplicación que organiza y abre enlaces externos de streaming: uso, contenido de terceros, privacidad y contacto.',
    en: 'Terms of Service for AceZone, an app that organizes and opens external streaming links: use, third-party content, privacy, and contact.',
  },
  wattly: {
    es: 'Términos de Servicio de Wattly, una aplicación que muestra el precio de la luz por horas en España: fuente de datos, alertas, privacidad, límites y contacto.',
    en: 'Terms of Service for Wattly, an app that shows hourly electricity prices in Spain: data source, price alerts, privacy, limits, and contact.',
  },
}
