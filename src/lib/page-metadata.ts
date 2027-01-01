import type { Language, LanguageMetadata } from './language-client'
import type { CaseStudyProject } from './professional-profile'
import { PROFESSIONAL_PROFILE } from './professional-profile'
import { projectLead } from './project-text'
import {
  DEVELOPS,
  EXPERIENCE,
  HOME_LOCATION,
  ROLE_TITLE,
} from './profile-summary'
import {
  getAlternatePaths,
  PAGE_LAST_MODIFIED,
  SITE_URL,
  type IndexablePath,
} from './site'

const PORTFOLIO_URL = new URL('/', SITE_URL).toString()
export const PERSON_ID = `${PORTFOLIO_URL}#person`

const WEBSITE_ID = `${PORTFOLIO_URL}#website`
const PERSON_IMAGE = new URL('/sergio-morales-avatar.png', SITE_URL).toString()
const KNOWS_ABOUT = [
  ...new Set(
    PROFESSIONAL_PROFILE.capabilities.flatMap(
      (capability) => capability.technologies,
    ),
  ),
]

/** The single Person node, embedded in full wherever a page references it. */
export function createPerson(language: Language) {
  return {
    '@type': 'Person',
    '@id': PERSON_ID,
    name: PROFESSIONAL_PROFILE.person.name,
    alternateName: 'SergioGMR',
    url: PORTFOLIO_URL,
    jobTitle: 'Tech Lead Full Stack',
    description:
      language === 'es'
        ? `${ROLE_TITLE.es} en ${HOME_LOCATION}. Desarrolla ${DEVELOPS.es} y ${EXPERIENCE.es}.`
        : `${ROLE_TITLE.en} based in ${HOME_LOCATION}. Develops ${DEVELOPS.en} and ${EXPERIENCE.en}.`,
    image: PERSON_IMAGE,
    homeLocation: {
      '@type': 'Place',
      name: HOME_LOCATION,
      address: {
        '@type': 'PostalAddress',
        addressLocality: HOME_LOCATION,
        addressCountry: 'ES',
      },
    },
    knowsAbout: KNOWS_ABOUT,
    knowsLanguage: ['es', 'en'],
    alumniOf: {
      '@type': 'EducationalOrganization',
      name: PROFESSIONAL_PROFILE.education[0]!.institution[language],
    },
    sameAs: [
      PROFESSIONAL_PROFILE.links.github,
      PROFESSIONAL_PROFILE.links.linkedin,
      PROFESSIONAL_PROFILE.links.twitter,
      PROFESSIONAL_PROFILE.links.manfred,
    ],
  }
}

function pageSchema(
  type: string,
  path: string,
  language: Language,
  title: string,
  description: string,
  author: Record<string, unknown> = createPerson(language),
) {
  const localizedPath = getAlternatePaths(path)[language] as IndexablePath
  return {
    '@context': 'https://schema.org',
    '@type': type,
    '@id': `${new URL(localizedPath, SITE_URL)}#page`,
    url: new URL(localizedPath, SITE_URL).toString(),
    name: title,
    description,
    inLanguage: language,
    dateModified: PAGE_LAST_MODIFIED[localizedPath],
    author,
  }
}

/** What the home card shows; the home and terms pages share it. */
const HOME_CARD_ALT: Record<Language, string> = {
  es: `${PROFESSIONAL_PROFILE.person.name}, Tech Lead Full Stack. Arquitectura y desarrollo web con Laravel.`,
  en: `${PROFESSIONAL_PROFILE.person.name}, Full Stack Tech Lead. Web architecture and development with Laravel.`,
}

function createTermsMetadata(
  app: string,
  path: string,
  descriptions: Record<Language, string>,
): LanguageMetadata {
  const entry = (language: Language) => {
    const title =
      language === 'es'
        ? `Términos de Servicio — ${app}`
        : `Terms of Service — ${app}`
    const description = descriptions[language]
    return {
      title,
      description,
      imageAlt: HOME_CARD_ALT[language],
      schema: pageSchema('WebPage', path, language, title, description),
    }
  }
  return { es: entry('es'), en: entry('en') }
}

const homeEntry = (language: Language) => {
  const title =
    language === 'es'
      ? 'Sergio Morales Rodríguez — Tech Lead Full Stack | Laravel'
      : 'Sergio Morales Rodríguez — Full Stack Tech Lead | Laravel'
  const description =
    language === 'es'
      ? 'Sergio Morales Rodríguez, Tech Lead Full Stack en Las Palmas. Arquitectura y desarrollo web con Laravel, APIs y coordinación de desarrollo y DevOps.'
      : 'Sergio Morales Rodríguez, a Full Stack Tech Lead based in Las Palmas. Laravel web architecture and development, APIs, and development and DevOps coordination.'
  return {
    title,
    description,
    imageAlt: HOME_CARD_ALT[language],
    schema: {
      ...pageSchema('ProfilePage', '/', language, title, description, {
        '@id': PERSON_ID,
      }),
      isPartOf: {
        '@type': 'WebSite',
        '@id': WEBSITE_ID,
        url: PORTFOLIO_URL,
        name: PROFESSIONAL_PROFILE.person.name,
        alternateName: 'SergioGMR',
        inLanguage: ['es', 'en'],
        publisher: { '@id': PERSON_ID },
      },
      mainEntity: createPerson(language),
    },
  }
}

export const PAGE_METADATA = {
  home: { es: homeEntry('es'), en: homeEntry('en') },
  acezone: createTermsMetadata('AceZone', '/acezone/tos', {
    es: 'Términos de Servicio de AceZone, una aplicación que organiza y abre enlaces externos de streaming: uso, contenido de terceros, privacidad y contacto.',
    en: 'Terms of Service for AceZone, an app that organizes and opens external streaming links: use, third-party content, privacy, and contact.',
  }),
  wattly: createTermsMetadata('Wattly', '/wattly/tos', {
    es: 'Términos de Servicio de Wattly, una aplicación que muestra el precio de la luz por horas en España: fuente de datos, alertas, privacidad, límites y contacto.',
    en: 'Terms of Service for Wattly, an app that shows hourly electricity prices in Spain: data source, price alerts, privacy, limits, and contact.',
  }),
} satisfies Record<string, LanguageMetadata>

/**
 * The project itself, apart from the page about it. `image` is the absolute URL
 * of the page's social card, which only the build knows.
 */
function projectEntity(
  project: CaseStudyProject,
  language: Language,
  pageUrl: string,
  image?: string,
) {
  const { game } = project
  return {
    '@type': game ? 'VideoGame' : 'CreativeWork',
    '@id': `${pageUrl}#project`,
    name: project.title[language],
    description: projectLead(project, language),
    inLanguage: game?.language ?? language,
    creator: { '@id': PERSON_ID },
    url: project.evidenceUrl,
    ...(image && { image }),
    keywords: project.technologies,
    ...(game && {
      gamePlatform: game.platform,
      playMode: `https://schema.org/${game.playMode}`,
    }),
  }
}

export function createCaseStudyMetadata(
  project: CaseStudyProject,
  image?: string,
): LanguageMetadata {
  const entry = (language: Language) => {
    const title = `${project.title[language]} — ${project.titleFocus[language]} | Sergio Morales Rodríguez`
    const description = projectLead(project, language)
    const pageUrl = new URL(
      getAlternatePaths(`/proyectos/${project.id}`)[language],
      SITE_URL,
    ).toString()
    return {
      title,
      description,
      imageAlt:
        language === 'es'
          ? `${project.title.es}, proyecto de ${PROFESSIONAL_PROFILE.person.name}, con una captura de su interfaz`
          : `${project.title.en}, a project by ${PROFESSIONAL_PROFILE.person.name}, with a screenshot of its interface`,
      schema: {
        ...pageSchema(
          'WebPage',
          `/proyectos/${project.id}`,
          language,
          title,
          description,
        ),
        breadcrumb: {
          '@type': 'BreadcrumbList',
          itemListElement: [
            {
              '@type': 'ListItem',
              position: 1,
              name: language === 'es' ? 'Proyectos' : 'Projects',
              item: `${SITE_URL}${language === 'es' ? '/' : '/en'}#proyectos`,
            },
            {
              '@type': 'ListItem',
              position: 2,
              name: project.title[language],
              item: pageUrl,
            },
          ],
        },
        mainEntity: projectEntity(project, language, pageUrl, image),
      },
    }
  }
  return { es: entry('es'), en: entry('en') }
}
