import { describe, expect, test } from 'bun:test'

import {
  projectLead,
  projectRowText,
  projectStatement,
  updatedLabel,
} from './project-text'

const project = {
  title: { es: 'Calima', en: 'Calima' },
  definition: { es: 'un juego de lógica', en: 'a logic game' },
  summary: { es: 'Ocho casos.', en: 'Eight cases.' },
}

describe('project sentences', () => {
  test('states what the project is in each language', () => {
    expect(projectStatement(project, 'es')).toBe('Calima es un juego de lógica')
    expect(projectStatement(project, 'en')).toBe('Calima is a logic game')
  })

  test('leads with the statement followed by the summary', () => {
    expect(projectLead(project, 'es')).toBe(
      'Calima es un juego de lógica. Ocho casos.',
    )
    expect(projectLead(project, 'en')).toBe(
      'Calima is a logic game. Eight cases.',
    )
  })

  test('opens the home row with the capitalized definition', () => {
    expect(projectRowText(project, 'es')).toBe(
      'Un juego de lógica. Ocho casos.',
    )
    expect(projectRowText(project, 'en')).toBe('A logic game. Eight cases.')
  })
})

describe('updated date label', () => {
  test('writes the date in words in each language', () => {
    expect(updatedLabel('2026-12-24', 'es')).toBe(
      'Actualizado el 24 de diciembre de 2026',
    )
    expect(updatedLabel('2026-12-24', 'en')).toBe('Updated December 24, 2026')
  })

  test('formats in UTC, so no time zone moves the day', () => {
    const zone = process.env.TZ
    try {
      for (const tz of ['Pacific/Honolulu', 'Pacific/Kiritimati']) {
        process.env.TZ = tz
        expect(updatedLabel('2027-01-01', 'en')).toBe('Updated January 1, 2027')
      }
    } finally {
      if (zone === undefined) delete process.env.TZ
      else process.env.TZ = zone
    }
  })
})
