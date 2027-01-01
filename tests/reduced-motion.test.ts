import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { Window } from 'happy-dom'

const root = join(import.meta.dirname, '..')
const readProjectFile = (path: string) => readFileSync(join(root, path), 'utf8')
const css = readProjectFile('src/styles/globals.css')
const pageShell = readProjectFile('src/components/layout/PageShell.astro')

describe('reduced motion', () => {
  test('disables direct animation and keeps revealed content visible', () => {
    const mediaStart = css.indexOf('@media (prefers-reduced-motion: reduce)')
    expect(mediaStart).toBeGreaterThan(-1)

    const reducedRule = css.slice(mediaStart)
    expect(reducedRule).toMatch(/\*,\s*\*::before,\s*\*::after\s*\{/s)
    expect(reducedRule).toMatch(/animation:\s*none\s*!important/)
    expect(reducedRule).toMatch(/transition-duration:\s*0\.01ms\s*!important/)
    expect(reducedRule).toMatch(
      /\[data-animate\][^{]*\{[^}]*opacity:\s*1\s*!important/s,
    )
    expect(reducedRule).toMatch(
      /\[data-animate\][^{]*\{[^}]*transform:\s*none\s*!important/s,
    )
  })

  test('reveals observer content immediately for reduced-motion users', () => {
    expect(pageShell).toContain("'(prefers-reduced-motion: reduce)'")
    expect(pageShell).toContain("element.classList.add('is-visible')")
    expect(pageShell).toContain("!('IntersectionObserver' in window)")
  })

  test('makes a clipped focused menu link immediately visible with reduced motion', () => {
    const browser = new Window()
    try {
      const matchMedia = browser.matchMedia.bind(browser)
      browser.matchMedia = (query) => {
        const result = matchMedia(query)
        if (query === '(prefers-reduced-motion: reduce)')
          Object.defineProperty(result, 'matches', { value: true })
        return result
      }
      browser.document.body.innerHTML = `
        <nav data-section-nav>
          <a data-section-link href="/#experiencia">Experience</a>
        </nav>`
      const nav = browser.document.querySelector('nav')!
      const link = nav.querySelector('a')!
      Object.defineProperties(nav, {
        clientWidth: { value: 288 },
        scrollWidth: { value: 380 },
      })
      nav.getBoundingClientRect = () => new browser.DOMRect(16, 0, 288, 44)
      link.getBoundingClientRect = () =>
        new browser.DOMRect(290 - nav.scrollLeft, 0, 74, 44)
      const unexpectedScroll = () => {
        throw new Error(
          'focus reveal must be immediate and confined to the nav',
        )
      }
      browser.scrollTo = unexpectedScroll
      nav.scrollTo = unexpectedScroll
      link.scrollIntoView = unexpectedScroll
      const script = /<script is:inline>([\s\S]+?)<\/script>/.exec(
        pageShell,
      )?.[1]
      expect(script).toBeDefined()
      browser.eval(script!)

      link.focus()
      expect(nav.scrollLeft).toBe(60)
      expect(browser.document.activeElement).toBe(link)
    } finally {
      browser.close()
    }
  })
})
