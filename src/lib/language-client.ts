export type Language = 'es' | 'en'

export interface LanguageMetadataEntry {
  title: string
  description: string
  imageAlt: string
  schema?: Record<string, unknown>
}

export type LanguageMetadata = Record<Language, LanguageMetadataEntry>

const SCROLL_KEYS = [
  'ArrowUp',
  'ArrowDown',
  'PageUp',
  'PageDown',
  'Home',
  'End',
  ' ',
]

function getFragmentTarget(document: Document, fragment: string) {
  try {
    return document.getElementById(decodeURIComponent(fragment.slice(1)))
  } catch {
    return null
  }
}

/** Enhance real language links without changing URL-owned content or metadata. */
export function initializeLanguage(document: Document): () => void {
  const browser = document.defaultView
  const hero = document.getElementById('inicio')
  const nav = hero ? document.querySelector('[data-section-nav]') : null
  const canTrackSection = nav && browser && 'IntersectionObserver' in browser
  const header = nav?.closest('header')
  const sectionLinks =
    nav?.querySelectorAll<HTMLAnchorElement>('[data-section-link]') ?? []
  const sections = [
    hero,
    ...Array.from(sectionLinks, (link) =>
      document.getElementById(link.hash.slice(1)),
    ),
  ]
  const languageLinks = Array.from(
    document.querySelectorAll<HTMLAnchorElement>('[data-language-link]'),
  )

  let fragment = ''
  let anchorSection: HTMLElement | null = null
  let detailAnchor: HTMLElement | null = null
  let fragmentJump: 'pending' | 'ended' | null = null

  function setLinkHash(hash: string) {
    for (const link of languageLinks) {
      const currentHref = link.getAttribute('href')
      const path = currentHref?.split('#')[0]
      if (!path) continue
      const href = `${path}${hash}`
      if (href !== currentHref) link.setAttribute('href', href)
    }
  }

  function updateReadingSection() {
    if (
      !nav ||
      (fragment && !anchorSection) ||
      (!nav.hasAttribute('data-section-tracked') && fragmentJump !== 'ended')
    ) {
      setLinkHash(fragment)
      return
    }

    const activeHash =
      nav.querySelector<HTMLAnchorElement>('[data-section-link][aria-current]')
        ?.hash ?? ''
    let fragmentInView =
      anchorSection && `#${anchorSection.id}` === (activeHash || '#inicio')
    if (detailAnchor && browser) {
      const { top, bottom } = detailAnchor.getBoundingClientRect()
      const headerBottom = header?.getBoundingClientRect().bottom ?? 0
      fragmentInView = top < browser.innerHeight && bottom > headerBottom
    }

    // The browser may cross several sections during a native fragment jump.
    if (fragmentJump === 'pending') {
      if (!fragmentInView) {
        setLinkHash(fragment)
        return
      }
      fragmentJump = 'ended'
    }
    setLinkHash(fragmentInView ? fragment : activeHash)
  }

  function readLocationHash(allowFragmentJump = true) {
    fragment = browser?.location.hash ?? ''
    const target = fragment ? getFragmentTarget(document, fragment) : null
    anchorSection = target
      ? (sections.find((section) => section?.contains(target)) ?? null)
      : null
    detailAnchor = anchorSection && anchorSection !== target ? target : null
    fragmentJump =
      allowFragmentJump && canTrackSection && anchorSection ? 'pending' : null
  }

  function handleHashChange() {
    readLocationHash()
    if (fragment) setLinkHash(fragment)
    else updateReadingSection()
  }

  function refreshDetailAnchor() {
    if (detailAnchor) updateReadingSection()
  }

  function endFragmentJump(event: Event) {
    if (event.defaultPrevented || fragmentJump !== 'pending') return
    fragmentJump = 'ended'
    updateReadingSection()
  }

  function handleWheel(event: WheelEvent) {
    if (event.deltaY !== 0) endFragmentJump(event)
  }

  function handleScrollKey(event: KeyboardEvent) {
    if (!SCROLL_KEYS.includes(event.key)) return
    if (
      document.activeElement?.closest(
        'input, textarea, select, button, [contenteditable]',
      )
    )
      return
    endFragmentJump(event)
  }

  const navigationType = (
    browser?.performance?.getEntriesByType?.('navigation')[0] as
      PerformanceNavigationTiming | undefined
  )?.type
  readLocationHash(navigationType !== 'back_forward')
  // The inline tracker may have already run before this deferred module.
  updateReadingSection()
  browser?.addEventListener('hashchange', handleHashChange)
  nav?.addEventListener('sectionchange', updateReadingSection)
  if (canTrackSection) {
    browser?.addEventListener('scroll', refreshDetailAnchor, { passive: true })
    browser?.addEventListener('resize', refreshDetailAnchor)
    browser?.addEventListener('wheel', handleWheel, { passive: true })
    browser?.addEventListener('touchmove', endFragmentJump, { passive: true })
    browser?.addEventListener('keydown', handleScrollKey)
    document.addEventListener('scrollend', endFragmentJump)
  }

  return () => {
    browser?.removeEventListener('hashchange', handleHashChange)
    nav?.removeEventListener('sectionchange', updateReadingSection)
    browser?.removeEventListener('scroll', refreshDetailAnchor)
    browser?.removeEventListener('resize', refreshDetailAnchor)
    browser?.removeEventListener('wheel', handleWheel)
    browser?.removeEventListener('touchmove', endFragmentJump)
    browser?.removeEventListener('keydown', handleScrollKey)
    document.removeEventListener('scrollend', endFragmentJump)
  }
}

export function initializeBrowserLanguage(): void {
  initializeLanguage(document)
}

export function serializeJsonForScript(value: unknown): string {
  return JSON.stringify(value)
    .replaceAll('&', '\\u0026')
    .replaceAll('<', '\\u003c')
    .replaceAll('>', '\\u003e')
    .replaceAll('\u2028', '\\u2028')
    .replaceAll('\u2029', '\\u2029')
}
