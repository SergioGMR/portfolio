import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { Window } from 'happy-dom'

import {
  initializeLanguage,
  serializeJsonForScript,
  type LanguageMetadata,
} from '../src/lib/language-client'
import { PAGE_METADATA } from '../src/lib/page-metadata'

const metadata = PAGE_METADATA.home

let browser: Window
let document: Document
let cleanup: () => void = () => undefined

const metaContent = (selector: string) =>
  document.querySelector<HTMLMetaElement>(selector)?.content

const renderFixture = (pageMetadata: LanguageMetadata) => {
  document.documentElement.lang = 'es'
  document.documentElement.innerHTML = `
    <head>
      <title>${pageMetadata.es.title}</title>
      <meta name="description" content="${pageMetadata.es.description}">
      <meta property="og:title" content="${pageMetadata.es.title}">
      <meta property="og:description" content="${pageMetadata.es.description}">
      <meta property="og:locale" content="es_ES">
      <meta property="og:image:alt" content="${pageMetadata.es.imageAlt}">
      <meta name="twitter:title" content="${pageMetadata.es.title}">
      <meta name="twitter:description" content="${pageMetadata.es.description}">
      <meta name="twitter:image:alt" content="${pageMetadata.es.imageAlt}">
      <script type="application/ld+json">${serializeJsonForScript(pageMetadata.es.schema)}</script>
    </head>
    <body>
      <span data-lang-content="es">Español</span>
      <span data-lang-content="en">English</span>
      <a data-language-link href="/" hreflang="es">ES</a>
      <a data-language-link href="/en" hreflang="en">EN</a>
    </body>`
}

function renderTrackedHome() {
  document.body.insertAdjacentHTML(
    'beforeend',
    `<header>
      <nav data-section-nav>
        <a data-section-link href="/#experiencia">Experience</a>
        <a data-section-link href="/#contacto">Contact</a>
      </nav>
    </header>
    <main id="main-content">
      <section id="inicio"></section>
      <section id="experiencia"><article id="experiencia-tecandu"></article></section>
      <section id="contacto"></section>
    </main>`,
  )
  const nav = browser.document.querySelector('[data-section-nav]')!
  const reportSection = (id?: string) => {
    nav.setAttribute('data-section-tracked', '')
    nav.querySelectorAll('a').forEach((link) => {
      if (link.getAttribute('href') === `/#${id}`)
        link.setAttribute('aria-current', 'true')
      else link.removeAttribute('aria-current')
    })
    nav.dispatchEvent(new browser.Event('sectionchange'))
  }
  const switchHref = () =>
    document
      .querySelector('[data-language-link][hreflang="en"]')
      ?.getAttribute('href')
  const changeHash = (hash: string) => {
    browser.location.hash = hash
    browser.dispatchEvent(new browser.HashChangeEvent('hashchange'))
  }
  return { reportSection, switchHref, changeHash }
}

beforeEach(() => {
  browser = new Window({ url: 'https://sgmr.dev/' })
  document = browser.document as unknown as Document
  renderFixture(metadata)
})

afterEach(() => {
  cleanup()
  cleanup = () => undefined
  browser.close()
})

describe('language client', () => {
  test('keeps Spanish URL metadata when storage prefers English', () => {
    browser.localStorage.setItem('language', 'en')
    document.documentElement.lang = 'es'
    cleanup = initializeLanguage(document)
    expect(document.documentElement.lang).toBe('es')
    expect(document.title).toBe(metadata.es.title)
    expect(metaContent('meta[name="description"]')).toBe(
      metadata.es.description,
    )
    expect(browser.localStorage.getItem('language')).toBe('en')
  })

  test('keeps English URL metadata when storage prefers Spanish or throws', () => {
    document.documentElement.lang = 'en'
    document.title = metadata.en.title
    document
      .querySelector('meta[name="description"]')
      ?.setAttribute('content', metadata.en.description)
    browser.localStorage.setItem('language', 'es')
    cleanup = initializeLanguage(document)
    expect(document.documentElement.lang).toBe('en')
    expect(metaContent('meta[name="description"]')).toBe(
      metadata.en.description,
    )
    expect(browser.localStorage.getItem('language')).toBe('es')
    cleanup()
    for (const method of ['getItem', 'setItem']) {
      Object.defineProperty(browser.localStorage, method, {
        value: () => {
          throw new Error('blocked')
        },
      })
    }
    expect(() => {
      cleanup = initializeLanguage(document)
    }).not.toThrow()
    expect(document.documentElement.lang).toBe('en')
  })

  test('keeps real language navigation links and carries home section hash', () => {
    browser.location.hash = '#proyectos'
    document.body.innerHTML = '<a data-language-link href="/en">English</a>'
    cleanup = initializeLanguage(document)
    expect(document.querySelector('a')?.getAttribute('href')).toBe(
      '/en#proyectos',
    )
    expect(document.documentElement.lang).toBe('es')
  })

  test('reads the current section if tracking started before language enhancement', () => {
    const { reportSection, switchHref, changeHash } = renderTrackedHome()
    reportSection('contacto')
    cleanup = initializeLanguage(document)
    expect(switchHref()).toBe('/en#contacto')

    changeHash('#main-content')
    reportSection('experiencia')
    expect(switchHref()).toBe('/en#main-content')
    changeHash('#unrecognized')
    reportSection('contacto')
    expect(switchHref()).toBe('/en#unrecognized')
    changeHash('')
    reportSection()
    expect(switchHref()).toBe('/en')
  })

  test('holds the initial fragment until the tracker reaches it, then follows the reading section', () => {
    const { reportSection, switchHref } = renderTrackedHome()
    browser.location.hash = '#contacto'
    cleanup = initializeLanguage(document)
    reportSection('experiencia')
    browser.dispatchEvent(new browser.KeyboardEvent('keydown', { key: 'Tab' }))
    browser.dispatchEvent(
      new browser.KeyboardEvent('keydown', { key: 'Enter' }),
    )
    browser.dispatchEvent(new browser.Event('pointerdown'))
    expect(switchHref()).toBe('/en#contacto')
    reportSection('contacto')
    reportSection('experiencia')
    expect(switchHref()).toBe('/en#experiencia')
  })

  test('retains the specific fragment after a hash change until its target comes into view', () => {
    const { reportSection, switchHref, changeHash } = renderTrackedHome()
    const detail = document.getElementById('experiencia-tecandu')!
    browser.innerHeight = 844
    let detailTop = 1000
    detail.getBoundingClientRect = () =>
      new browser.DOMRect(0, detailTop, 390, 160)

    cleanup = initializeLanguage(document)
    reportSection('contacto')
    changeHash('#experiencia-tecandu')
    reportSection('experiencia')
    expect(switchHref()).toBe('/en#experiencia-tecandu')

    detailTop = 140
    browser.dispatchEvent(new browser.Event('scroll'))
    detailTop = -200
    browser.dispatchEvent(new browser.Event('scroll'))
    expect(switchHref()).toBe('/en#experiencia')
  })

  test('follows the restored reading position when a history reload has an older fragment', () => {
    const { reportSection, switchHref } = renderTrackedHome()
    browser.location.hash = '#contacto'
    Object.defineProperty(browser, 'performance', {
      value: {
        now: browser.performance.now.bind(browser.performance),
        getEntriesByType: () => [{ type: 'back_forward' }],
      },
    })
    cleanup = initializeLanguage(document)
    reportSection('experiencia')
    expect(switchHref()).toBe('/en#experiencia')
  })

  for (const [name, interrupt] of [
    [
      'wheel',
      () =>
        browser.dispatchEvent(new browser.WheelEvent('wheel', { deltaY: 10 })),
    ],
    [
      'touch scroll',
      () => browser.dispatchEvent(new browser.Event('touchmove')),
    ],
    [
      'scroll key',
      () =>
        browser.dispatchEvent(
          new browser.KeyboardEvent('keydown', { key: 'PageDown' }),
        ),
    ],
    [
      'scrollend',
      () => browser.document.dispatchEvent(new browser.Event('scrollend')),
    ],
  ] as const) {
    test(`tracks the reading section after the jump is ended by ${name}`, () => {
      const { reportSection, switchHref, changeHash } = renderTrackedHome()
      cleanup = initializeLanguage(document)
      reportSection('experiencia')
      changeHash('#contacto')
      expect(switchHref()).toBe('/en#contacto')
      interrupt()
      expect(switchHref()).toBe('/en#experiencia')

      changeHash('#contacto')
      cleanup()
      interrupt()
      expect(switchHref()).toBe('/en#contacto')
    })
  }

  test('honors a new explicit anchor and keeps a visible detail until it leaves the viewport', () => {
    const { reportSection, switchHref, changeHash } = renderTrackedHome()
    const header = document.querySelector('header')!
    const detail = document.getElementById('experiencia-tecandu')!
    browser.innerHeight = 844
    header.getBoundingClientRect = () => new browser.DOMRect(0, 0, 390, 88)
    let detailTop = 144
    detail.getBoundingClientRect = () =>
      new browser.DOMRect(0, detailTop, 390, 160)

    cleanup = initializeLanguage(document)
    reportSection('contacto')
    changeHash('#experiencia-tecandu')
    expect(switchHref()).toBe('/en#experiencia-tecandu')
    reportSection('experiencia')
    expect(switchHref()).toBe('/en#experiencia-tecandu')

    detailTop = -80
    browser.dispatchEvent(new browser.Event('scroll'))
    expect(switchHref()).toBe('/en#experiencia')
    detailTop = 144
    browser.dispatchEvent(new browser.Event('scroll'))
    expect(switchHref()).toBe('/en#experiencia-tecandu')

    cleanup()
    detailTop = 900
    browser.dispatchEvent(new browser.Event('scroll'))
    reportSection('contacto')
    changeHash('#inicio')
    expect(switchHref()).toBe('/en#experiencia-tecandu')
  })

  test('updates shared fragments on equivalent pages and removes its listener on cleanup', () => {
    browser.location.hash = '#main-content'
    document.body.innerHTML =
      '<main id="main-content"></main><a data-language-link href="/en/acezone/tos#main-content">English</a>'
    browser.localStorage.setItem('language', 'en')
    cleanup = initializeLanguage(document)
    expect(document.querySelector('a')?.getAttribute('href')).toBe(
      '/en/acezone/tos#main-content',
    )
    browser.location.hash = ''
    browser.dispatchEvent(new browser.HashChangeEvent('hashchange'))
    expect(document.querySelector('a')?.getAttribute('href')).toBe(
      '/en/acezone/tos',
    )
    browser.location.hash = '#main-content'
    browser.dispatchEvent(new browser.HashChangeEvent('hashchange'))
    expect(document.querySelector('a')?.getAttribute('href')).toBe(
      '/en/acezone/tos#main-content',
    )
    cleanup()
    browser.location.hash = ''
    browser.dispatchEvent(new browser.HashChangeEvent('hashchange'))
    expect(document.querySelector('a')?.getAttribute('href')).toBe(
      '/en/acezone/tos#main-content',
    )
    expect(browser.localStorage.getItem('language')).toBe('en')
  })

  test('escapes closing script text without changing metadata values', () => {
    const unsafe = structuredClone(metadata)
    unsafe.en.description = '</script><script>alert(1)</script>'

    const serialized = serializeJsonForScript(unsafe)

    expect(serialized).not.toContain('</script>')
    expect(JSON.parse(serialized)).toEqual(unsafe)
  })
})
