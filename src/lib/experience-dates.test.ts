import { describe, expect, test } from 'bun:test'

import { ONGOING_LABEL, monthYear } from './experience-dates'

const datesOfYear = Array.from(
  { length: 12 },
  (_, month) => `2024-${String(month + 1).padStart(2, '0')}-15`,
)

describe('experience dates', () => {
  // Written out so the labels cannot change with the ICU of the build machine
  // ("dic." and "Sept" are both real ICU outputs).
  test('writes every month without dots in each language', () => {
    expect(datesOfYear.map((date) => monthYear(date, 'es').label)).toEqual(
      'ene feb mar abr may jun jul ago sep oct nov dic'
        .split(' ')
        .map((month) => `${month} 2024`),
    )
    expect(datesOfYear.map((date) => monthYear(date, 'en').label)).toEqual(
      'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'
        .split(' ')
        .map((month) => `${month} 2024`),
    )
  })

  test('gives the year and month as the machine-readable value', () => {
    expect(monthYear('2023-12-01', 'es').datetime).toBe('2023-12')
    expect(monthYear('2024-04-23', 'en').datetime).toBe('2024-04')
  })

  test('reads the calendar date as written, so no time zone moves the month', () => {
    const zone = process.env.TZ
    try {
      for (const timeZone of ['Pacific/Kiritimati', 'Pacific/Pago_Pago']) {
        process.env.TZ = timeZone
        expect(monthYear('2024-01-01', 'en')).toEqual({
          datetime: '2024-01',
          label: 'Jan 2024',
        })
        expect(monthYear('2023-12-31', 'es').label).toBe('dic 2023')
      }
    } finally {
      if (zone === undefined) delete process.env.TZ
      else process.env.TZ = zone
    }
  })

  test('labels an ongoing role in each language', () => {
    expect(ONGOING_LABEL).toEqual({ es: 'Actualidad', en: 'Present' })
  })

  test('rejects a value that is not a calendar date', () => {
    for (const value of ['2024-13-01', '2024-00-01', 'diciembre'])
      expect(() => monthYear(value, 'es'), value).toThrow(value)
  })
})
