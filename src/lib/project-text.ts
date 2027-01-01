import type { Language } from './language-client'
import type { Project } from './professional-profile'

/**
 * The sentences about a project, built from its record. The case page, the home
 * rows, the meta description, the structured data and the FAQ all read them
 * here, so they cannot drift apart.
 */
type Described = Pick<Project, 'title' | 'definition' | 'summary'>

const IS: Record<Language, string> = { es: 'es', en: 'is' }
const DATE_LOCALE: Record<Language, string> = { es: 'es-ES', en: 'en-US' }
const UPDATED: Record<Language, string> = {
  es: 'Actualizado el',
  en: 'Updated',
}

/** "Calima es un juego…", with no full stop, so it can also be listed. */
export function projectStatement(
  project: Pick<Described, 'title' | 'definition'>,
  language: Language,
): string {
  return `${project.title[language]} ${IS[language]} ${project.definition[language]}`
}

/** Visible lead of the case page, and its meta description. */
export function projectLead(project: Described, language: Language): string {
  return `${projectStatement(project, language)}. ${project.summary[language]}`
}

/** Home row text; the row title already names the project. */
export function projectRowText(project: Described, language: Language): string {
  const definition = project.definition[language]
  return `${definition.charAt(0).toUpperCase()}${definition.slice(1)}. ${project.summary[language]}`
}

/** Visible last-change line; `updatedAt` is a calendar date, read in UTC. */
export function updatedLabel(updatedAt: string, language: Language): string {
  const date = new Intl.DateTimeFormat(DATE_LOCALE[language], {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${updatedAt}T00:00:00Z`))
  return `${UPDATED[language]} ${date}`
}
