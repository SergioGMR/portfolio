# Portfolio UI follow-up · 2027-01-01

**Implemented locally and independently approved on 2027-01-01.**
The keyboard follow-up is complete. Device checks remain open.
The verification notes below describe the local build before the user
separately authorized commits, push and deployment on 2027-01-01.

## Goal and scope

Keep readers in the same section when they switch languages, keep keyboard
focus in view and bring the work closer to the top of the mobile home page.
Then remove repeated wording along the route from Projects to Contact.

The review covered local `dev` at `fb2e853` **plus** the uncommitted
[Rick y Mau and Manfred work](portfolio-rick-y-mau-manfred.md). It measured
27 routes at nine widths in both themes. All 486 layouts had one H1 and
fit the viewport. Individual menu links could still be clipped.
These results describe the checkout. Production was outside the review.

Keep the Índice design from the local `ui-ux-improvements.md` plan, its
type, blue accent, section numbers, straight edges and real screenshots.
Keep the
[project and search decisions](projects-seo-ui-20261224.md), especially
D1–D2, D4 and D6–D8. Rick y Mau leads once, with its order example and image.
Keep all ten full project rows, their order, routes and public facts.
Exclude a redesign, new dependencies, CV or image regeneration, changes
to other projects, external uploads, commits, pushes and deployment.

## Implementation

- [x] **U0 · Baseline — orchestrator, after approval.** Record the current
      diff and rerun the checks below before edits. Capture the reference views
      and journeys on the same build. Reconcile any intervening changes first.
      The previous suite had five failures also present on clean `fb2e853`
      (two Chromium launches and three process-list checks denied by macOS).
      Compare actual failures again without skipping or weakening tests.

### First priority · navigation

- [x] **U1 · Keep the reading section — executor, after U0.** Connect
      `src/lib/language-client.ts` to the active section already tracked by
      `src/components/layout/PageShell.astro`. On home, update real language
      links as the section changes. Avoid a second observer, forced scrolling
      and history entries on scroll. Respect initial deep links, a more
      specific anchor such as `#experiencia-tecandu` while visible, and the
      return to the top. Preserve unrelated fragments, localized paths, case
      and terms links, native new tabs and the static fallback without JS.

  At 320, 390 and 1440 px, test ES → EN and EN → ES after reaching Contact
  by its CTA, by scrolling from the top and by scrolling from Projects
  after clicking its CTA. Only the six direct journeys kept Contact.
  Require **18/18** to land on Contact, retain the theme and return to the
  previous position with Back. Cover initial load, hash changes and
  cleanup in `tests/language-client.test.ts` and
  `tests/built-page-runtime.test.ts`.

- [x] **U2 · Reveal keyboard focus — executor, after U1.** In the local
      WebKit viewer, three Shift+Tabs from the Contact menu link left 44 px
      of Experience hidden in Spanish and 33 px in English at 390 px.
      In `PageShell.astro`, reveal the focused link with the smallest horizontal
      adjustment needed. Preserve focus, page Y and manual menu position when
      the link already fits. Keep the existing active-section update on exit.

  Check Tab and Shift+Tab from the page start, theme control and Contact
  at 320, 375, 390, 430 and 768 px in both languages. Check resizing,
  reduced motion and focus leaving the menu. The viewer did not activate
  `:focus-visible`. Check the outline and edge mask in foreground Safari
  before changing either. Cover the behavior in
  `tests/built-page-runtime.test.ts` and `tests/reduced-motion.test.ts`.

  In `src/components/LanguageToggleLite.astro`, include the visible codes
  in the accessible names (`ES, Español` and `EN, English`). Preserve
  `lang`, `hreflang` and the current page. Check both axe findings and
  `tests/interface.test.ts`. Avoid a stranded slash in the Spanish header
  at 320 px. Verify the 20 px theme control observed in WebKit by testing
  its real hit area in mobile Safari. Adjust `src/components/ThemeToggleLite.astro`
  only if needed for a 44 px target. Retain the native select, system
  preference, light and dark modes and persistence on reload.

### Second priority · mobile reading

- [x] **U3 · Lead with the work — executor, after U2.** In
      `src/components/sections/HeroSection.astro`, remove the repeated opening
      sentence and decorative arrow, tighten mobile gaps and arrange the three
      profile facts in label/value rows that can wrap. Keep the name, H1 copy
      and tracking, specialty, focus, location, team experience and all three
      actions including the localized CV. Wider tracking added an English line
      at 390 px. Update the exact intro assertions in
      `tests/built-page-runtime.test.ts` for both languages.

  At 390 × 844 px in Spanish, make the Projects heading visible without
  scrolling. The trial moved its start from y = 915 to 781 px. The first
  project can sit below the fold. Check English wrapping and desktop spacing.

- [x] **U4 · Shorten repeated FAQ links — executor, after U3.** In
      `src/components/sections/FaqSection.astro` and `src/lib/profile-faq.ts`,
      show full localized project titles as links, retaining descriptive
      accessible names. Use two columns where they fit and allow long titles
      to wrap at 320 px. Keep six visible answers before Contact, all ten
      project definitions and destinations in order, and 44 px minimum link
      heights. Avoid an accordion or new schema. The Spanish answer measured
      841 px high at 390 px and 621 px in the trial. Compare like for like.
      Check titles, definitions, accessible names and hrefs in
      `src/lib/profile-faq.test.ts` and `tests/built-page-runtime.test.ts`.

### Third priority · editorial consistency

- [x] **U5 · Remove repetitions — executor, after U4.** In
      `src/components/sections/`, pair the tools in `SkillsSection.astro`
      with one documented example per relevant paragraph from
      `src/lib/professional-profile.ts`. Explain coordination in plain language.
      In `ExperienceSection.astro`, omit the duplicate current label where
      the date already conveys it. Keep roles, relationship types, dates,
      machine-readable times, education and language levels. Shorten the
      invitation in `AboutContactSection.astro`. Keep the visible address,
      both email subjects and three 48 px profile links, including Manfred.
      Preserve `Person.sameAs` and use email for direct contact.

  Compare `src/components/pages/CaseStudyPage.astro` without the redundant
  case label. Keep breadcrumbs, H1, lead, product link, author, date and
  metadata. Check localized copy and facts in
  `src/lib/professional-profile.test.ts`, `tests/built-page-runtime.test.ts`
  and `tests/page-metadata.test.ts`.

  For the U3–U5 home edits, set `HOME_UPDATED_AT` in `src/lib/site.ts` to
  the actual date of the last content change. In `tests/site.test.ts`,
  cover both older and newer project dates and check the built sitemap.
  The `lastmod` for `/` and `/en` must reflect the latest home or project
  change. Retain project and legal dates for presentation-only edits.

- [x] **U6 · Match language and destination — executor, after U5.** The
      English 404 action currently opens the Spanish home. In `src/pages/404.astro`,
      provide one static bilingual error page with language-marked exits to
      `/` and `/en`, one H1 and an empty alt for a decorative avatar. Verify
      without JS. Keep `noindex, follow` and omit canonical, alternates and
      schema. In `src/components/pages/AceZoneTerms.astro`, lowercase Spanish
      `enero` only. Preserve all dates and legal meaning. Check both destinations
      and the error-page contract in `tests/built-page-runtime.test.ts` and
      `scripts/verify-portfolio-output.ts`.

## Verification and release boundary

- [x] **U7 · Integration and independent review — orchestrator and reviewer,
      after U1–U6.** Freeze the diff. Review it against this plan, compare
      before/after captures, retest corrections and record remaining limits.

For each behavioral change, observe a failing focused test before the fix,
then pass it and refactor. Serialize edits to shared tests, caches and build
outputs. Run `bun run format:check`, `bun run check`, `bun run test`,
`bun run build` (includes `bun run verify:output`) and `git diff --check`.

Repeat the two homes, 20 cases, four terms pages and 404 in light and dark
at 320, 375, 390, 430, 768, 1024, 1280, 1440 and 1920 px. Require one H1,
no page overflow, readable controls and intact home → Rick y Mau → other
language → index navigation. Check original AVIF assets, contrast, keyboard,
reduced motion and the 160 ms stagger limit. On desktop, verify that links
remain legible and show a clear hover state in both themes. Record NOT_RUN
with a reason if pointer testing is unavailable. Treat trial distances as
comparison points, never fixed CSS heights.

**Open evidence.** Can foreground Safari reproduce the focus mask and small
native hit area? Record PASS, FAIL or NOT_RUN with reasons for browser,
device and assistive-technology checks. Disclose any screenshot fallback.
Keep unconfirmed device-specific adjustments pending. Publication requires
a separate request.

## Local verification · 2027-01-01

### U0 · Starting point

The checkout was on `dev` at `fb2e853`, with 27 tracked changes, no staged
changes and the Rick y Mau and Manfred work already present. Saved the diff,
source files and original build separately before editing. A temporary copy
matched all 118 build and test inputs by SHA-256. Its compiled output was
identical to the existing `dist`.

- **PASS** — Format, Git whitespace, Astro check (67 files), build (27 pages)
  and output verification. The last three used the copy because the checkout
  refused to remove Vite's generated cache directory (`EPERM`).
- **FAIL** — The copy passed 861 tests. The same five browser and process
  failures reported at planning time remained. Running in the checkout
  also blocked the runtime fixture build on that cache directory.
- **WebKit** — 486 layouts fit, with one H1 each. Captured 162 reference
  viewports and home sections. Original AVIFs were used for layout. For
  screenshots only, Sharp decoded the same images to PNG in memory.
  Contact survived 6/18 language changes. 15/30 keyboard paths clipped
  a link. Axe flagged both language names. The Spanish Projects heading
  started at 915.4 px and the FAQ project item took 841.3 px at 390 × 844.
  All 18 trips through the first case and back to the index succeeded.

### Navigation checks

- **U1** — Six regression tests failed on the previous code. All 337
  focused tests passed after implementation. WebKit kept Contact, the
  theme and the Back position in 18/18 journeys. All six detail-anchor
  journeys passed, including returning to the top without adding history.
- **U2** — Twelve tests exposed the previous behavior. All 357 focused
  checks passed after the change. WebKit showed the focused link in
  30/30 keyboard journeys and four resize sequences with normal and
  simulated reduced motion. All five axe samples cleared both language
  label findings. The native select, outline and edge mask are unchanged.
- [x] **U1a · End of page — executor, after U2.** An extra test found
      that at 1920 × 1080 and 1440 × 1120 the FAQ can still win the section
      tracker at the very bottom. The existing tracker now handles the page end
      and rechecks the limit when fonts load. Four end-of-page and two font
      tests failed before their respective fixes. All 352 focused tests passed.
      WebKit passed 22/22 journeys down to Contact and back through FAQ.

### Reading checks

- **U3** — The full Projects heading moved from 915.4 to 779.4 px at
  390 × 844 in both languages. The H1 kept its line count. At 320 px the
  CV label now fits on one line in both languages and both secondary
  actions are 48 px high. Six initial tests and two button tests failed
  before their fixes. The 346 runtime and 20 interface tests then passed.
- **U4** — Four checks failed on the repeated link wording. All 379
  focused tests passed after implementation. At 390 × 844 the project
  answer fell from 841.3 to 621.3 px in Spanish and from 796.3 to
  576.3 px in English. All ten links fit at seven widths in both languages.
  At 320 px, UploadIMG - Desktop wraps to 45 px and the other links are
  at least 44 px high. The five axe samples showed no violations.
- **U5** — Nine editorial tests and four date checks failed before the
  changes. One further test narrowed the testing example to the documented
  CI/CD work. All 397 focused and 51 interface and FAQ tests passed.
  The sitemap and both home profiles now use 2027-01-01. The other 24
  dates, project facts, email subjects, profiles and destinations match U0.
- [x] **U1b · Contact heading on narrow screens — executor, after U5.**
      On cold loads with local font requests delayed by 185 ms, the sticky
      header obscured part of the Contact heading on 9 of 18 mobile visits
      even though the correct section was active. We tried allowing for the
      font swap in AboutContactSection.astro. The first
      CSS pass kept all 18 headings visible but exposed a cropped FAQ link
      above Contact on a same-page jump. Clearing the margin when the fonts
      settled helped. U7b later removed this workaround entirely. No forced
      scroll. All 18 cold visits passed, and 22/22
      same-page button jumps matched their original positions. Two CSS
      checks, then six initial-state and four cleanup checks exposed the
      prior behavior. The final focused run passed 362 tests.
- **U6** — Eight failures reproduced the 404 and month issues before the
  change. All 584 focused checks passed. Both language exits opened their
  own home on 6/6 real navigations with JavaScript disabled. Both 48 px
  controls fit in 12 WebKit views including 320 × 568. Axe reported no
  issues on those views. The only legal text change was Enero to enero.
- [x] **U1c · Back without a cached page — executor, after U6.** A repeat
      run kept the correct language, section and theme but lost the original
      position on one of 18 journeys. A fresh WebKit process reproduced it.
      When Back reloads the document instead of restoring it from cache,
      the experimental margin offset the old position by 93 px at 390 × 844.
      Two focused tests failed before excluding history restoration from the
      adjustment. The retest passed 365 tests, 4/4 fresh WebKit returns and
      18/18 journeys including cached returns. All headings cleared the header.

### U7 · Independent review and integration

- [x] **U7a · Review corrections — executor, after first review.** Matched
      Happy DOM event and element types and removed a redundant await. All
      67 files passed Astro check. Six tests exposed a lost target in transit
      and six covered the static margin. All 372 focused checks then passed.
      The language link retained its explicit destination throughout 18 slow
      loads. Static same-page jumps kept their positions in 10/10 cases.
- [x] **U7b · Restore a stale fragment — executor, after U7a.** In two
      additional fresh WebKit processes, Back restored the reading position
      and then animated to an old Projects fragment. Both controls and both
      affected journeys kept the correct position when smooth scrolling was
      disabled in a diagnostic copy. A second check confirmed the same issue
      when changing languages before an in-page jump finished. An instant
      native arrival also cleared the header on 18/18 cold visits without
      the extra margin. Replaced that workaround with instant native
      fragment navigation on document arrival only. Six focused tests failed
      on the previous code. All 374 passed after the change. WebKit kept
      the right destination on 12/12 interrupted or ongoing jumps and 18/18
      cold visits. The two stale fragments returned to the exact position.
- [x] **U7c · Resume motion after arrival — executor, after U7b.** In the
      isolated WebKit viewer, two restored documents kept the temporary
      scroll behavior. The viewer dispatched pageshow and resolved the font
      promise but supplied no animation frames. Restoring the preference in
      the next task fixed it. Two regressions failed first and all 374 focused
      tests then passed. Eighteen fresh WebKit returns kept the exact scroll
      position, URL, language, theme and motion preference. The 10 same-page
      jumps with JavaScript disabled also passed.

### U7 · Frozen build

- **PASS** — Git whitespace and Prettier in the checkout. The frozen
  source copy matched all 118 inputs. Astro check reported zero errors,
  warnings or hints across 67 files. The build produced 27 pages and
  passed output verification. All 257 content comparisons passed,
  including project order, destinations, metadata and dates.
- **FAIL** — The full suite passed 911 tests, up from 861 in U0.
  The five failures matched U0 by name and cause. Chromium could not
  launch to check the CV and social card. Three process checks could
  not run ps. In the checkout, Vite still could not remove its cache,
  which blocked check, build and the runtime fixture (554 passed,
  six failed). A transient missing PID file in an earlier run did not
  recur in either final run.

### U7 · Final results

- **PASS** — WebKit checked all 486 combinations of 27 routes, nine
  widths and two themes. Each had one H1 and fit the screen. All 162
  viewport captures and 81 original AVIF files decoded successfully.
  The viewer needed in-memory PNG decoding for screenshots. Layouts
  used the original AVIFs. Images, PDFs and fonts matched U0 byte for byte.
- **PASS** — Contact survived 18/18 switches, up from 6/18. All 28
  delayed-font arrivals kept the right language link, a visible heading
  and the usual motion preference. The 22 same-page jumps kept their
  original positions. The six detailed or unrelated anchor journeys,
  120 section checks and 18 Rick y Mau returns also passed.
- **PASS** — All 30 keyboard journeys kept the focused link visible,
  up from 15. Four resize journeys covered normal and simulated reduced
  motion. The longest reveal delay was 160 ms. All six 404 exits worked
  without JavaScript. At 390 × 844, Projects started at 779.4 px in both
  languages. The Spanish project answer in the FAQ measured 621.3 px.
- **PASS** — Axe reported zero violations across five home samples
  and 12 error-page views. The home checks left some contrast and
  visible-label results incomplete. Separate computed-style and name
  checks covered those. The 100 simulated hover states all changed
  visibly and the lowest sampled contrast ratio was 5.32 to 1.
- **NOT_RUN** — Foreground Safari, iPhone hit testing, VoiceOver and
  physical pointer checks were unavailable. The isolated WebKit viewer
  did not expose a real focus-visible state or touch area. The native
  theme control, edge mask and focus outline remain unchanged.
- **APPROVED** — The independent reviewer confirmed all four fixes,
  reviewed the frozen diff, then approved the final visual evidence.
  Both local outputs, `dist` and `.vercel/output/static`, matched the
  verified build across all 133 files. The checkout passed
  `bun run verify:output` and `git diff --check`. The diff covers 24
  source, test and verification files relative to the starting tree.
  Existing work is intact. Nothing was staged, committed or deployed.
- **Comparison** — The offline file
  `~/Downloads/portfolio-antes-y-despues-20270101.html` contains 17
  verified pairs. Navigation and rendering passed at 320, 390 and
  1440 px. No screenshots were added to the site.

The execution records show OpenAI gpt-6.3-astra with persistent effort
for orchestration, overriding the configured gpt-6.2-astra high.
The investigator and memory agent used gpt-6-luna with medium and low
effort respectively. Execution used gpt-6.2-sol high and independent
review used gpt-6.2-astra high.

## Follow-up · Keyboard position and browser availability

- [x] **U2a · Preserve page Y — executor, within U2.** The 30/30 result
      covered horizontal visibility only. The original and revised recordings
      both show that native Tab can move the page vertically inside the sticky
      menu. Fourteen WebKit reproductions at seven widths in ES and EN showed
      a shift of 61 to 83 px per key. A temporary trial compensated for the
      root scroll padding on header controls only. All 14 sequences then
      held their position and 42 link destinations remained unchanged.
      Removing scroll padding globally hid headings under the header.
      The fix is scoped to the header in `src/components/layout/PageShell.astro`.
      The new check in `tests/built-page-runtime.test.ts` failed before the
      change and now compares the compiled margins with the root padding
      at both breakpoints. All 361 focused tests passed. The ring, mask,
      native select, content targets and existing tracker are unchanged.
- [x] **U7d · Verify U2a — orchestrator and independent reviewer, after
      U2a.** Recheck the real vertical positions alongside visibility, compare
      destinations and both themes, then repeat the suite, output checks
      and independent review. Keep Safari and device evidence separate.

### U7d · Local results

- **APPROVED** — The independent reviewer checked the change and its
  regression test against the compiled CSS. In WebKit, 112 Tab and
  Shift+Tab presses across 14 ES/EN sequences at seven widths kept the
  focused link visible without moving the page. All 42 anchor destinations
  matched their original positions. In the broader keyboard recordings,
  30/30 journeys now preserved page Y, up from 10/30. All 140 focused
  menu positions were stable, up from 50.
- **PASS** — Prettier passed. Astro checked the 67 files in the original
  checkout without diagnostics using a temporary configuration with
  an isolated cache. The frozen build used 118 matching inputs and
  produced 27 pages. The original source and public directories were
  also checked through a temporary project with symlink resolution
  preserved. No dependencies or project settings changed.
- **FAIL** — Each of the two isolated full test runs passed 912 tests.
  The five failures matched U0 by name and cause, with two Chromium
  launches and three process-list checks blocked. The default cache in
  the checkout still failed with EPERM. The local Vercel adapter also
  could not remove its generated server directory in place.
- **Device checks** — WebKit exposed both localized language names and
  all ten FAQ project names on four home views, plus both languages on
  two 404 views. In eight mobile layouts, the theme select measured
  20 CSS px high. The DOM and native WebKit coordinate scans each hit
  21 rows. An isolated label trial reached 44 without moving the header.
  The real touch area on iPhone is still unknown.
- **PASS** — All 486 layouts kept their geometry and all 162 screenshots
  matched the previous local build byte for byte. All 257 content checks
  passed. The 18 language journeys, 18 fresh returns, 28 delayed-font
  arrivals, 12 interrupted jumps, 10 jumps without JavaScript and
  18 Rick y Mau returns also passed. All 81 original AVIFs decoded.
- **Simulation** — The isolated viewer had no active screen. With a
  test-only substitute for the focus-visible selector in memory, the
  existing 2 px outline stayed inside all 120 links and the mask cleared
  across six widths, both languages and both themes. All 100 simulated
  hover states changed, with a minimum sampled contrast of 5.32 to 1.
  Foreground Safari, iPhone touch, physical pointer and VoiceOver remain
  **NOT_RUN**. No selector, outline or mask changes were made to the site.
- **APPROVED** — The independent reviewer also checked the final evidence
  and the offline Spanish home sample in
  `~/Downloads/portfolio-prueba-safari-20270101.html`. At 320, 390 and
  1440 px, four Shift+Tabs took focus from Contact to Projects and four
  Tabs returned it to Contact with no vertical movement. Escape opened
  the results and focused the title. This local file embeds 47 assets.
  The diagnostic panel is separate from the site.
- **PASS** — All 133 files in each local output, `dist` and
  `.vercel/output/static`, matched the reviewed build byte for byte.
  The checkout passed `bun run verify:output` and `git diff --check`.
  The source and test changes since the first approval are confined to
  `PageShell.astro` and `built-page-runtime.test.ts`. Nothing was staged,
  committed, pushed or deployed.
