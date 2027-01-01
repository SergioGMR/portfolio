import { afterEach, describe, expect, test } from 'bun:test'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

import sharp from 'sharp'

import { PROFESSIONAL_PROFILE } from '../src/lib/professional-profile'
import { findChromeExecutable } from './build-cv-pdfs'
import {
  CARD_SIZE,
  homeCardHtml,
  homeHeadline,
  projectCardHtml,
  readLightTokens,
  renderCard,
  screenshotFile,
} from './build-social-sources'

const root = new URL('../', import.meta.url)
const read = (path: string) => readFileSync(new URL(path, root), 'utf8')
const projects = PROFESSIONAL_PROFILE.projects
const locales = ['es', 'en'] as const
const tempDirs: string[] = []

async function tempDir(): Promise<string> {
  const directory = await mkdtemp(join(tmpdir(), 'social-test-'))
  tempDirs.push(directory)
  return directory
}

afterEach(async () => {
  await Promise.all(
    tempDirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })),
  )
})

const fontSources = (html: string) =>
  Array.from(html.matchAll(/url\("([^"]+)"\)/g), (match) => match[1]!)

function expectLocalFonts(html: string): void {
  const sources = fontSources(html)
  expect(sources).toHaveLength(2)
  for (const source of sources) {
    expect(source).toStartWith('file://')
    expect(source).toContain('/node_modules/@fontsource-variable/')
    expect(existsSync(fileURLToPath(source))).toBe(true)
  }
  expect(html).not.toMatch(/https?:\/\//)
}

/** Visible text of the home H1 headline, without the author name above it. */
function heroHeadline(locale: 'es' | 'en'): string {
  const hero = read('src/components/sections/HeroSection.astro')
  const block = new RegExp(
    `<span data-lang-content="${locale}">([\\s\\S]*?<span class="text-primary">[^<]*</span>)\\s*</span>`,
  ).exec(hero)?.[1]
  expect(block).toBeDefined()
  return block!
    .replaceAll("{' '}", ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

describe('light tokens', () => {
  test('are read from the :root block of globals.css, not from the dark theme', () => {
    const tokens = readLightTokens(read('src/styles/globals.css'))
    expect(tokens).toEqual({
      background: '210 12% 97%',
      foreground: '216 22% 7%',
      primary: '217 80% 42%',
      border: '216 13% 86%',
      muted: '218 11% 38%',
    })
  })

  test('fail loudly when a token is missing', () => {
    expect(() => readLightTokens(':root { --background: 0 0% 0%; }')).toThrow(
      '--foreground',
    )
  })
})

describe('home card', () => {
  test.each(locales)('the %s headline is the H1 of the home', (locale) => {
    expect(homeHeadline(locale)).toBe(heroHeadline(locale))
  })

  test.each(locales)('shows the %s texts and nothing per project', (locale) => {
    const html = homeCardHtml(locale)
    expect(html).toContain(`<html lang="${locale}">`)
    expect(html).toContain(PROFESSIONAL_PROFILE.person.name)
    expect(html).toContain('sgmr.dev')
    expect(html).toContain(
      `${homeHeadline(locale).replace(' Laravel.', '')} <span class="accent">Laravel.</span>`,
    )
    expect(html).toContain(PROFESSIONAL_PROFILE.person.location[locale])
    expect(html).toContain('Laravel · APIs · DevOps')
    expectLocalFonts(html)
  })

  test('takes its colours from the light tokens', () => {
    const html = homeCardHtml('es')
    for (const value of Object.values(
      readLightTokens(read('src/styles/globals.css')),
    ))
      expect(html).toContain(`hsl(${value})`)
  })
})

describe('project cards', () => {
  test('one card serves both languages: titles are the same in both', () => {
    for (const project of projects)
      expect(project.title.es).toBe(project.title.en)
  })

  test('shows name, domain, title, screenshot and three technologies, no role', () => {
    for (const project of projects) {
      const html = projectCardHtml(project)
      const text = html
        .replace(/<style>[\s\S]*?<\/style>/, '')
        .replace(/<[^>]+>/g, '\n')
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
      expect(text).toEqual([
        PROFESSIONAL_PROFILE.person.name,
        'sgmr.dev',
        project.title.es,
        project.technologies.slice(0, 3).join(' · '),
      ])
      // A role in the footer would claim it was held on this project.
      expect(html).not.toContain('Tech Lead')
      expect(html).toContain(
        `src="${Bun.pathToFileURL(screenshotFile(project.imageKey)).href}"`,
      )
      expectLocalFonts(html)
    }
  })

  test('escapes every text that goes into the markup', () => {
    const html = projectCardHtml({
      ...projects[0]!,
      title: { es: '<b> & "q" \'s', en: 'x' },
      technologies: ['<script>', 'A&B', 'C>D', 'E'],
    })
    expect(html).toContain('&lt;b&gt; &amp; &quot;q&quot; &#39;s')
    expect(html).toContain('&lt;script&gt; · A&amp;B · C&gt;D')
    expect(html).not.toContain('<script>')
    expect(html).not.toContain('<b>')
  })

  test('shrinks the title so long ones fit their column', () => {
    const size = (title: string) =>
      /<h1 style="font-size:(\d+)px/.exec(
        projectCardHtml({ ...projects[0]!, title: { es: title, en: title } }),
      )?.[1]
    // Sizes of the approved prototypes.
    expect(size('Calima')).toBe('88')
    expect(size('Rick y Mau')).toBe('76')
    expect(size('UploadIMG - Desktop')).toBe('66')
  })

  test('finds the page screenshot of every project from its image key', () => {
    for (const project of projects) {
      const file = screenshotFile(project.imageKey)
      expect(existsSync(file)).toBe(true)
      expect(file).toMatch(
        new RegExp(
          `/src/assets/(projects|experience)/${project.imageKey}\\.(webp|avif)$`,
        ),
      )
    }
    expect(() => screenshotFile('missing-project')).toThrow('missing-project')
  })

  test('types no project data into the script', () => {
    const source = read('scripts/build-social-sources.ts')
    for (const project of projects) {
      expect(source).not.toContain(`'${project.id}'`)
      expect(source).not.toContain(project.title.es)
    }
  })
})

describe('committed cards', () => {
  async function expectCard(
    path: string,
    format: 'jpeg' | 'png',
    maxBytes: number,
  ): Promise<void> {
    const file = fileURLToPath(new URL(path, root))
    expect(existsSync(file)).toBe(true)
    const metadata = await sharp(file).metadata()
    expect([metadata.format, metadata.width, metadata.height]).toEqual([
      format,
      CARD_SIZE.width,
      CARD_SIZE.height,
    ])
    expect(statSync(file).size).toBeGreaterThan(10_000)
    expect(statSync(file).size).toBeLessThan(maxBytes)
  }

  test('are 1200x630 as the Open Graph card requires', () => {
    expect(CARD_SIZE).toEqual({ width: 1200, height: 630 })
  })

  test('there is exactly one per project, none left over', () => {
    expect(readdirSync(new URL('src/assets/social/', root)).sort()).toEqual(
      projects.map(({ id }) => `${id}.png`).sort(),
    )
  })

  test.each(projects.map(({ id }) => id))(
    'ships a 1200x630 PNG under 700 KB for %s',
    async (id) => {
      await expectCard(`src/assets/social/${id}.png`, 'png', 700_000)
    },
  )

  test('ships one home JPEG under 200 KB per language, and they differ', async () => {
    await expectCard('public/og.jpg', 'jpeg', 200_000)
    await expectCard('public/og-en.jpg', 'jpeg', 200_000)
    expect(
      readFileSync(new URL('public/og.jpg', root)).equals(
        readFileSync(new URL('public/og-en.jpg', root)),
      ),
    ).toBe(false)
  })
})

const chromeAvailable = (() => {
  try {
    findChromeExecutable(process.env)
    return true
  } catch {
    return false
  }
})()
const chromeSkipReason = chromeAvailable
  ? ''
  : ' (skipped: no Chromium; set CV_CHROME_PATH or install the Playwright one)'

const failureOf = (promise: Promise<unknown>): Promise<string> =>
  promise.then(
    () => 'resolved',
    (error: unknown) => (error as Error).message,
  )

describe('renderCard', () => {
  async function fakeBrowser(script: string[]): Promise<{
    directory: string
    chromePath: string
  }> {
    const directory = await tempDir()
    const chromePath = join(directory, 'fake browser')
    await writeFile(chromePath, ['#!/bin/sh', ...script, ''].join('\n'), {
      mode: 0o755,
    })
    return { directory, chromePath }
  }

  test.skipIf(!chromeAvailable)(
    `screenshots the markup at 1200x630, deterministically${chromeSkipReason}`,
    async () => {
      const directory = await tempDir()
      const tempRoot = await tempDir()
      const chromePath = findChromeExecutable(process.env)
      const [first, second] = [
        join(directory, 'first.png'),
        join(directory, 'second.png'),
      ]
      for (const outputPath of [first, second])
        await renderCard({
          html: projectCardHtml(projects[0]!),
          outputPath,
          chromePath,
          tempRoot,
        })
      const metadata = await sharp(first).metadata()
      expect([metadata.format, metadata.width, metadata.height]).toEqual([
        'png',
        1200,
        630,
      ])
      expect(readFileSync(first).equals(readFileSync(second))).toBe(true)
      // The bottom-right corner is the card background, so nothing was cut off
      // by a viewport smaller than the window.
      const { data } = await sharp(first)
        .extract({ left: 1199, top: 629, width: 1, height: 1 })
        .raw()
        .toBuffer({ resolveWithObject: true })
      expect(Array.from(data.subarray(0, 3))).toEqual([246, 247, 248])
      expect(readdirSync(tempRoot)).toEqual([])
    },
    90_000,
  )

  test('kills a hung browser and removes its temporary files', async () => {
    const { directory, chromePath } = await fakeBrowser([
      "trap '' TERM",
      'while :; do sleep 0.2; done',
    ])
    const tempRoot = await tempDir()
    const outputPath = join(directory, 'card.png')

    const failure = await failureOf(
      renderCard({
        html: '<!doctype html>',
        outputPath,
        chromePath,
        tempRoot,
        timeoutMs: 300,
        killGraceMs: 300,
      }),
    )

    expect(failure).toMatch(/timed out after \d+ms/)

    expect(existsSync(outputPath)).toBe(false)
    expect(readdirSync(tempRoot)).toEqual([])
  }, 15_000)

  test('reports a browser that fails and removes its temporary files', async () => {
    const { directory, chromePath } = await fakeBrowser([
      'echo boom >&2',
      'exit 3',
    ])
    const tempRoot = await tempDir()

    const failure = await failureOf(
      renderCard({
        html: '<!doctype html>',
        outputPath: join(directory, 'card.png'),
        chromePath,
        tempRoot,
      }),
    )

    expect(failure).toContain('(3): boom')

    expect(readdirSync(tempRoot)).toEqual([])
  })
})

/**
 * Runs `renderCard` in a child process, which the interruption kills. `setup`
 * arms the failure point before the script under test is loaded.
 */
async function interruptedRender(
  browser: string[],
  setup: string[],
): Promise<{ signal: unknown; left: string[]; directory: string }> {
  const directory = await tempDir()
  const tempRoot = await tempDir()
  const chromePath = join(directory, 'fake browser')
  await writeFile(chromePath, ['#!/bin/sh', ...browser, ''].join('\n'), {
    mode: 0o755,
  })
  const child = join(directory, 'child.ts')
  const script = fileURLToPath(new URL('scripts/build-social-sources.ts', root))
  const options = {
    html: '<!doctype html>',
    outputPath: join(directory, 'card.png'),
    chromePath,
    tempRoot,
  }
  await writeFile(
    child,
    [
      ...setup,
      `const { renderCard } = await import(${JSON.stringify(script)})`,
      `await renderCard(${JSON.stringify(options)})`,
    ].join('\n'),
  )
  const spawned = Bun.spawn([process.execPath, child], {
    cwd: fileURLToPath(root),
    stdout: 'ignore',
    stderr: 'ignore',
  })
  await spawned.exited
  return {
    signal: spawned.signalCode,
    left: readdirSync(tempRoot),
    directory,
  }
}

describe('renderCard interrupted', () => {
  const signals = ['SIGINT', 'SIGTERM', 'SIGHUP'] as const

  test.each(signals)(
    'by %s while the card is encoded leaves no temporary files',
    async (signal) => {
      const { signal: killedBy, left } = await interruptedRender(
        [
          'for arg in "$@"; do',
          '  case "$arg" in --screenshot=*) echo x > "${arg#--screenshot=}" ;; esac',
          'done',
        ],
        // An encoder that interrupts the process and never finishes.
        [
          "import { plugin } from 'bun'",
          'const card = {',
          '  extract: () => card,',
          '  removeAlpha: () => card,',
          '  png: () => card,',
          '  toFile: () => {',
          '    setInterval(() => {}, 1000)',
          `    process.kill(process.pid, '${signal}')`,
          '    return new Promise(() => {})',
          '  },',
          '}',
          'plugin({ setup(build) {',
          "  build.module('sharp', () => ({ exports: { default: () => card }, loader: 'object' }))",
          '} })',
        ],
      )
      expect(killedBy).toBe(signal)
      expect(left).toEqual([])
    },
    30_000,
  )

  test('still removes its files when the browser group cannot be killed', async () => {
    let directory = ''
    try {
      const result = await interruptedRender(
        // The browser records its pid, interrupts its parent and keeps running.
        [
          'echo $$ > "$(dirname "$0")/main.pid"',
          'kill -TERM $PPID',
          'sleep 30',
        ],
        [
          'const kill = process.kill.bind(process)',
          'process.kill = (pid, signal) => {',
          "  if (pid < 0 && signal === 'SIGKILL') throw new Error('EPERM')",
          '  return kill(pid, signal)',
          '}',
        ],
      )
      directory = result.directory
      expect(result.signal).toBe('SIGTERM')
      expect(result.left).toEqual([])
    } finally {
      const pidFile = join(directory, 'main.pid')
      if (existsSync(pidFile))
        try {
          process.kill(-Number(readFileSync(pidFile, 'utf8')), 'SIGKILL')
        } catch {}
    }
  }, 30_000)
})
