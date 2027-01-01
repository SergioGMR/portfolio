import { existsSync, readFileSync, rmSync, statSync } from 'node:fs'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import sharp from 'sharp'

import { ROLE_TITLE } from '../src/lib/profile-summary'
import {
  PROFESSIONAL_PROFILE,
  type Locale,
  type Project,
} from '../src/lib/professional-profile'
import { SITE_URL } from '../src/lib/site'
import {
  FORWARDED_SIGNALS,
  defaultKillProcessGroup,
  findChromeExecutable,
  groupStillExists,
  signalGroup,
  terminateGroup,
} from './build-cv-pdfs'

/**
 * Renders the social (Open Graph) cards with headless Chromium:
 * `public/og.jpg` (Spanish home), `public/og-en.jpg` (English home) and
 * `src/assets/social/{id}.png`, one per project, used by both languages. The
 * files are committed; run this again after changing a project title, its
 * first three technologies, its screenshot, the home headline or the light
 * theme tokens. Fonts and screenshots are read from disk: no network.
 *
 * Usage: `bun run social:build`
 * Chromium: found as in `bun run cv:build` (`CV_CHROME_PATH` overrides it).
 */

export const CARD_SIZE = { width: 1200, height: 630 } as const

const CHROME_TIMEOUT_MS = 60_000
const CHROME_KILL_GRACE_MS = 2_000
const STDERR_DRAIN_MS = 1_000
/**
 * Full Chromium counts its own interface in `--window-size`, leaving a shorter
 * viewport: the window is taller than the card and the screenshot is cropped.
 */
const WINDOW_SLACK = 200

const rootUrl = new URL('../', import.meta.url)
const rootPath = (path: string) => fileURLToPath(new URL(path, rootUrl))
const fileUrl = (path: string) => Bun.pathToFileURL(path).href

const TOKEN_NAMES = {
  background: '--background',
  foreground: '--foreground',
  primary: '--primary',
  border: '--border',
  muted: '--muted-foreground',
} as const

type Tokens = Record<keyof typeof TOKEN_NAMES, string>

/** HSL components of the light theme, from the `:root` block of globals.css. */
export function readLightTokens(css: string): Tokens {
  const block = /:root\s*\{([^}]*)\}/.exec(css)?.[1] ?? ''
  return Object.fromEntries(
    Object.entries(TOKEN_NAMES).map(([key, name]) => {
      const value = new RegExp(`${name}:\\s*([^;]+);`).exec(block)?.[1]?.trim()
      if (!value) throw new Error(`globals.css: missing light token ${name}`)
      return [key, value]
    }),
  ) as Tokens
}

/** The rest of the home H1; a test keeps it equal to `HeroSection.astro`. */
const HEADLINE_FOCUS: Record<Locale, string> = {
  es: 'Arquitectura y desarrollo web con',
  en: 'Web architecture and development with',
}
const HEADLINE_ACCENT = 'Laravel.'

const headlineLead = (locale: Locale) =>
  `${ROLE_TITLE[locale]}. ${HEADLINE_FOCUS[locale]}`

export function homeHeadline(locale: Locale): string {
  return `${headlineLead(locale)} ${HEADLINE_ACCENT}`
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

function fontFace(family: string, weight: string, file: string): string {
  const url = fileUrl(rootPath(`node_modules/@fontsource-variable/${file}`))
  return `@font-face{font-family:${family};font-weight:${weight};font-display:block;src:url("${url}")}`
}

function cardStyles(): string {
  const tokens = readLightTokens(
    readFileSync(rootPath('src/styles/globals.css'), 'utf8'),
  )
  const color = (token: keyof Tokens) => `hsl(${tokens[token]})`
  return [
    fontFace(
      'CardDisplay',
      '200 800',
      'bricolage-grotesque/files/bricolage-grotesque-latin-opsz-normal.woff2',
    ),
    fontFace(
      'CardText',
      '400 700',
      'instrument-sans/files/instrument-sans-latin-wght-normal.woff2',
    ),
    '*{box-sizing:border-box;margin:0}',
    `body{width:${CARD_SIZE.width}px;height:${CARD_SIZE.height}px;background:${color('background')};color:${color('foreground')};font-family:CardText;display:flex;flex-direction:column;padding:0 56px;overflow:hidden}`,
    '.strip,.foot{display:flex;justify-content:space-between;align-items:center;height:76px}',
    '.strip{border-bottom:2px solid;font:600 22px CardText;letter-spacing:-.01em}',
    `.foot{border-top:2px solid;font:500 22px CardText;color:${color('muted')}}`,
    `.strip span:last-child,.accent{color:${color('primary')}}`,
    "h1{font-family:CardDisplay;font-variation-settings:'opsz' 96;font-weight:700;letter-spacing:-.045em;line-height:.96}",
    '.home{flex:1;display:flex;align-items:center}',
    '.project{flex:1;display:grid;grid-template-columns:360px 1fr;gap:40px;align-items:center}',
    '.project h1{overflow-wrap:anywhere}',
    `img{display:block;width:100%;aspect-ratio:15/8;object-fit:cover;border:2px solid ${color('border')}}`,
  ].join('\n')
}

/** The frame every card shares: author and domain, content, footer texts. */
function cardHtml(
  locale: Locale,
  content: string,
  footer: readonly string[],
): string {
  return [
    `<!doctype html><html lang="${locale}"><meta charset="utf-8"><style>${cardStyles()}</style>`,
    `<div class="strip"><span>${escapeHtml(PROFESSIONAL_PROFILE.person.name)}</span><span>${escapeHtml(new URL(SITE_URL).host)}</span></div>`,
    content,
    `<div class="foot">${footer.map((text) => `<span>${escapeHtml(text)}</span>`).join('')}</div>`,
  ].join('\n')
}

export function homeCardHtml(locale: Locale): string {
  return cardHtml(
    locale,
    `<div class="home"><h1 style="font-size:104px">${escapeHtml(headlineLead(locale))} <span class="accent">${HEADLINE_ACCENT}</span></h1></div>`,
    [PROFESSIONAL_PROFILE.person.location[locale], 'Laravel · APIs · DevOps'],
  )
}

/** The capture the project page shows: its own, or the one from experience. */
export function screenshotFile(imageKey: string): string {
  const found = [
    `src/assets/projects/${imageKey}.webp`,
    `src/assets/experience/${imageKey}.avif`,
  ]
    .map(rootPath)
    .find((path) => existsSync(path))
  if (!found) throw new Error(`No screenshot for image key "${imageKey}"`)
  return found
}

/** Title size that fits the 360px column, from the length of the title. */
function titleFontSize(title: string): number {
  if (title.length <= 8) return 88
  return title.length <= 10 ? 76 : 66
}

/** One card for both languages: the title and technologies do not change. */
export function projectCardHtml(
  project: Pick<Project, 'title' | 'technologies' | 'imageKey'>,
): string {
  const title = project.title.es
  const screenshot = fileUrl(screenshotFile(project.imageKey))
  return cardHtml(
    'es',
    `<div class="project"><h1 style="font-size:${titleFontSize(title)}px">${escapeHtml(title)}</h1><img src="${escapeHtml(screenshot)}" alt=""></div>`,
    [project.technologies.slice(0, 3).join(' · ')],
  )
}

export interface RenderCardOptions {
  html: string
  /** `.jpg` writes a JPEG, anything else a PNG. */
  outputPath: string
  chromePath: string
  /** Kill Chromium after this long (default 60s). */
  timeoutMs?: number
  /** Wait this long after SIGTERM before SIGKILL (default 2s). */
  killGraceMs?: number
  /** Directory for the temporary page and profile (default `os.tmpdir()`). */
  tempRoot?: string
}

type Browser = Parameters<typeof signalGroup>[0]

/**
 * The browser is outside the terminal's foreground group: on an interruption
 * stop it, remove the temporary files, then re-raise for the default behavior.
 * Returns the function that removes the handlers.
 */
function cleanUpOnInterruption(
  directory: string,
  browser: () => Browser | undefined,
): () => void {
  const forwarders = FORWARDED_SIGNALS.map((signal) => {
    const forward = () => {
      remove()
      // Independent steps: failing to stop the browser must not keep the files.
      try {
        const chrome = browser()
        if (chrome && groupStillExists(chrome.pid))
          signalGroup(chrome, 'SIGKILL', defaultKillProcessGroup)
      } catch {}
      try {
        rmSync(directory, { recursive: true, force: true })
      } catch {}
      process.kill(process.pid, signal)
    }
    process.on(signal, forward)
    return [signal, forward] as const
  })
  const remove = () => {
    for (const [signal, forward] of forwarders) process.off(signal, forward)
  }
  return remove
}

/** Screenshots `html` into `shot`, using `directory` for everything temporary. */
async function screenshot(
  html: string,
  directory: string,
  shot: string,
  chromePath: string,
  timeoutMs: number,
  killGraceMs: number,
  onSpawn: (browser: Browser) => void,
): Promise<void> {
  const page = join(directory, 'card.html')
  await writeFile(page, html)
  // Detached, as in the CV render: the browser leads its own process group, so
  // a timeout also stops its helpers.
  const chrome = Bun.spawn(
    [
      chromePath,
      '--headless',
      '--disable-gpu',
      '--no-first-run',
      '--no-default-browser-check',
      '--hide-scrollbars',
      '--force-device-scale-factor=1',
      '--force-color-profile=srgb',
      // Lets the fonts and the screenshot load before the capture.
      '--virtual-time-budget=5000',
      `--window-size=${CARD_SIZE.width},${CARD_SIZE.height + WINDOW_SLACK}`,
      `--user-data-dir=${join(directory, 'profile')}`,
      `--screenshot=${shot}`,
      fileUrl(page),
    ],
    { stdout: 'ignore', stderr: 'pipe', detached: true },
  )
  onSpawn(chrome)

  const stderrText = new Response(chrome.stderr).text().catch(() => '')
  const startedAt = Date.now()
  let termination: Promise<unknown> | undefined
  const timeout = setTimeout(() => {
    termination = terminateGroup(
      chrome,
      killGraceMs,
      defaultKillProcessGroup,
    ).catch((error: unknown) => error)
  }, timeoutMs)
  try {
    const exitCode = await chrome.exited
    clearTimeout(timeout)
    if (termination) {
      const cause = await termination
      throw new Error(
        `Chromium timed out after ${Date.now() - startedAt}ms (${chromePath})`,
        cause === undefined ? undefined : { cause },
      )
    }
    if (exitCode === 0 && existsSync(shot)) return
    // Bounded: a stray helper may keep the pipe open.
    let drain: ReturnType<typeof setTimeout> | undefined
    const stderr = await Promise.race([
      stderrText,
      new Promise<string>((resolve) => {
        drain = setTimeout(() => resolve(''), STDERR_DRAIN_MS)
      }),
    ]).finally(() => clearTimeout(drain))
    throw new Error(`Chromium failed to render (${exitCode}): ${stderr.trim()}`)
  } finally {
    clearTimeout(timeout)
  }
}

export async function renderCard({
  html,
  outputPath,
  chromePath,
  timeoutMs = CHROME_TIMEOUT_MS,
  killGraceMs = CHROME_KILL_GRACE_MS,
  tempRoot = tmpdir(),
}: RenderCardOptions): Promise<void> {
  const directory = await mkdtemp(join(tempRoot, 'social-chrome-'))
  let browser: Browser | undefined
  const removeForwarders = cleanUpOnInterruption(directory, () => browser)
  try {
    const shot = join(directory, 'shot.png')
    await screenshot(
      html,
      directory,
      shot,
      chromePath,
      timeoutMs,
      killGraceMs,
      (chrome) => {
        browser = chrome
      },
    )
    const card = sharp(shot)
      .extract({ left: 0, top: 0, ...CARD_SIZE })
      .removeAlpha()
    await mkdir(dirname(outputPath), { recursive: true })
    await (
      outputPath.endsWith('.jpg')
        ? card.jpeg({ quality: 90, mozjpeg: true, chromaSubsampling: '4:4:4' })
        : card.png({ compressionLevel: 9, palette: false })
    ).toFile(outputPath)
  } finally {
    // The handlers stay until the files are gone.
    try {
      await rm(directory, { recursive: true, force: true, maxRetries: 3 })
    } finally {
      removeForwarders()
    }
  }
}

export async function buildSocialCards(
  env: Record<string, string | undefined> = process.env,
): Promise<void> {
  const chromePath = findChromeExecutable(env)
  const cards = [
    { path: 'public/og.jpg', html: homeCardHtml('es') },
    { path: 'public/og-en.jpg', html: homeCardHtml('en') },
    ...PROFESSIONAL_PROFILE.projects.map((project) => ({
      path: `src/assets/social/${project.id}.png`,
      html: projectCardHtml(project),
    })),
  ]
  for (const { path, html } of cards) {
    const outputPath = rootPath(path)
    await renderCard({ html, outputPath, chromePath })
    console.log(`wrote ${path} (${statSync(outputPath).size} bytes)`)
  }
}

if (import.meta.main) {
  buildSocialCards().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : String(error))
    process.exitCode = 1
  })
}
