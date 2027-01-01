# Rick y Mau and Manfred on the portfolio

**Approved, implemented and independently reviewed locally on 2026-12-31.**

## Goal

Show what Sergio built for Rick y Mau through one order, from checkout to
pickup. Make his public Manfred profile easy to find in Spanish and English.
Keep the existing Índice design and the direct email options.

## Findings before implementation

- [sgmr.dev](https://sgmr.dev/) lists eight cases. The public
  [Rick y Mau case](https://sgmr.dev/proyectos/rick-y-mau) returns 404.
  Local `dev` at `fb2e853` is six commits ahead of its tracking ref. It
  already contains ten cases, with Rick y Mau first, its own image, ES/EN
  pages and social cards. Preserve the work in
  [the December plan](projects-seo-ui-20261224.md) and its privacy limits.
- [Rick y Mau](https://rickymau.com/) offers online ordering for pickup in
  Arucas. The kitchen marks items as ready and the counter can see when
  the order is ready for pickup. Describe that workflow without publishing
  operational data, inventing metrics or attributing third-party delivery
  to this system.
- [Manfred](https://www.getmanfred.com/perfil/sergiogmr) returned 200 and
  matched Sergio's name and public profiles. The signed-out view linked to
  GitHub and LinkedIn. No direct message action was visible. `LINKS.manfred`
  already holds this URL. Neither the published nor the local home links it.

### Unslop UI review of the public site

Measured the 22 sitemap pages and the 404 at 390 and 1440 CSS pixels in light
and dark. Each had one H1 and no horizontal page overflow at those widths.
Inspected the home at 320, 375 and 768 as well. These were browser viewports,
not physical devices. The unpublished local pages were checked as built HTML.

| Area       | Observation                                                                                                                                                                                             | Decision                                                                                                                             |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Decoration | Flat surfaces, square corners and real screenshots match the chosen index.                                                                                                                              | Keep the blue accent, section numbers and typefaces. Skip new badges and decorative frames.                                          |
| Wording    | The current local case lists several tools before explaining how they work together.                                                                                                                    | Give a concrete example of one order. Link to the public CV as Manfred and keep email for direct contact.                            |
| Hierarchy  | The public list gives every case the same weight. Projects start at y=930 on the Spanish 390 × 844 home.                                                                                                | Make the first project distinctive within the index. Keep the existing “Ver proyectos” anchor.                                       |
| Alignment  | At 390 px the content spans x=16–359. A 104 px image and a 14 px gap leave 225 px for text. Three lines clip 7/8 Spanish summaries and 6/8 English ones. At 320 px the email reaches the viewport edge. | Use the full mobile text width and preserve the 16 px gutters. Desktop content already aligns at x=105–1321 with 48 px section gaps. |
| Behavior   | “Contactar” reaches the section. The active nav item remains at x=393–477 outside x=16–359 until focused. Profile links already use the full 48 px row.                                                 | Preserve full-row links. Offer a narrow navigation fix without moving focus or scrolling the page vertically.                        |

Leave the four 20 px inline legal email links, 404, unrelated copy, CV files
and the rest of the site's visual identity alone. No forms, signed-in flows,
orders or messages were tested.

## Implementation

- [x] **R0** — Orchestrator and investigators. Compare production with the
      checkout, verify the product and public URL, measure the existing screens.
- [x] **R1** — Executor after approval. Reuse the single `rick-y-mau` record in
      `src/lib/professional-profile.ts` and the real image in
      `src/components/sections/ProjectsSection.astro`. Give the lead row a larger
      responsive image, full summary and a single accessible link to the localized
      case. On phones stack the image and text. Keep the other nine cases in order.
      Refine the case in both languages and keep derived FAQ, dates, metadata and
      tests consistent. Avoid a duplicate hero, project record or parallel route.
- [x] **R2** — Executor after R1. Add Manfred alongside LinkedIn and GitHub in
      `src/components/sections/AboutContactSection.astro` using the existing URL.
      Keep the profile links and `Person.sameAs` consistent in
      `src/lib/professional-profile.ts` and `src/lib/page-metadata.ts`. Preserve
      both email subjects and allow the address to fit at 320 px.
- [x] **R3** — Executor, mobile polish after R2. In `ProjectsSection.astro`
      give the remaining summaries the full width below the title and thumbnail
      without cutting off sentences. In `src/components/layout/PageShell.astro`
      reveal the active link within the horizontal nav without disrupting keyboard
      focus, manual scrolling or reduced motion. Keep the index compact. If a
      focused nav link prevents revealing the active section, defer that adjustment
      until focus leaves the nav.
- [x] **R4** — Independent reviewer, then orchestrator. Review the actual
      changes and tests, repeat the visual review and remove any redundant labels.

## Acceptance and risks

Use the existing Bun suite. Observe failing focused assertions before changes
and passing ones afterwards. Cover the profile, FAQ, metadata, built HTML and
navigation where affected in `src/lib/*.test.ts`, `tests/` and the existing
output verifier. Serialize writes to generated output and caches. Run
`bun run format:check`, `bun run check`, `bun run test` and
`bun run build` with its output verifier. Check both languages, themes,
keyboard, reduced motion, image sizing and layout at 320/375/390/768/1440 px.
Verify one lead case, ten total, correct links in both languages, readable
copy and distinct accessible names. Record any unavailable browser checks.

Local Chromium and WebKit could not start a working session during the
initial review. Only public pages were sent to the isolated remote browser.
Do not upload local work for testing. No new dependencies, changes to Rick y Mau,
commits, push, deployment or other remote changes are included.

**Scope** — R1–R3 locally, followed by independent review and validation in R4.

## Local verification on 2026-12-31

Rick y Mau leads the ten projects in both languages. The order example runs
from payment to pickup. Manfred is in Contact and `Person.sameAs`. Both email
subjects remain available. The mobile work includes full summaries and a
navigation adjustment that waits for keyboard focus to leave the menu.

- **PASS** — Focused assertions failed before the changes and passed afterwards.
  The final focused run passed 719 tests. Independent review approved the
  14 changed code and test files after the keyboard fix.
- **PASS** — `bun run format:check`, `bun run check` (67 files, no diagnostics),
  `bun run build` (27 pages), the output verifier and `git diff --check`.
  The checkout denied Vite's cache cleanup. The build used an isolated copy
  with all 119 inputs matched by SHA-256. The 133 generated files match both
  local output directories byte for byte. `bun run verify:output` passed again
  in the original checkout.
- **FAIL** — `bun run test` passed 861 tests and failed five. The unchanged
  `fb2e853` baseline passed 851 and failed the same five. macOS denied two
  Chromium launches for PDF and social card rendering and three uses of
  `ps` in browser cleanup tests.
- **PASS** — Local WebKit checked all 27 pages in both themes at the five
  requested widths (270 layouts). Each had one H1 and no horizontal page
  overflow. The home and case also passed at seven extra widths around
  breakpoints. Tab, Shift+Tab, Enter, manual scrolling, language switching
  and returning to the index worked. Reduced motion was simulated. At 320 px
  the address used 230 of the available 288 px.
- **Limits** — The local WebView selected the original AVIF files but could
  not paint them in screenshots. Sharp decoded the five lead variants and
  served equivalent PNG pixels in memory for captures only. Layout checks
  used the original assets. Axe reported the same two language-switcher
  label mismatches on the baseline and final pages. Physical devices and
  a live Chromium session were unavailable.

The changes remain local. No dependencies, CV files, remote systems or
deployment settings were changed.
