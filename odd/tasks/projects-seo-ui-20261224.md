# New projects, SEO/AEO/OG and UI round 3

Status: **DONE on 2026-12-24 — approved by the user, implemented, reviewed and verified. Committed on `dev` on 2026-12-25, one commit per unit; not pushed or deployed.**

## Objective

Add Calima and Rick y Mau as case studies, make the sitemap maintain itself,
and improve what the audit found in UI, SEO, GEO/AEO and social cards. Keep the
index design, routes, both locales, strict CSP and reduced-motion behavior.

## Audit (production, 2026-12-24)

Lighthouse home mobile and desktop, and `/proyectos/wattly` mobile: 100 in
performance, accessibility, best practices, SEO and agentic browsing; CLS 0.
The remaining work is what Lighthouse does not score.

| Finding                                         | Evidence                                                                                                  |
| ----------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| Home social card is outdated                    | `public/og.jpg`: old dark design, "SergioGMR / FullStack Developer"; the site says "Tech Lead Full Stack" |
| Case-study cards are bare screenshots           | No project or author name; 7 of 8 are upscaled from 900x480                                               |
| Sitemap is generated at build, but fed by hand  | `CASE_STUDY_IDS` and `PAGE_LAST_MODIFIED` in `src/lib/site.ts`                                            |
| Case pages never say what the project is        | `summary` only feeds the meta description; the hero's left column is about 375px empty at 1440px          |
| "View project" only at the end of the case page | `CaseStudyPage.astro`, `data-case-actions`                                                                |
| Late rows wait too long to appear               | `index * 80ms` applies even when a row enters alone: 560ms for row 8, 720ms for row 10                    |
| FAQ projects answer is a list of names          | `profile-faq.ts`, nothing quotable                                                                        |
| Short descriptions                              | TVRadar 90/85 characters, EN Duellum 102, EN Uploadimg 105                                                |
| Generic project entity                          | `CreativeWork` without image or public URL                                                                |
| Experience dates read as raw data               | "01/12/2023 — Actualidad"                                                                                 |

## Decisions

- **D1 Order:** Rick y Mau first (largest production Laravel system, matches the
  headline), Calima second, the rest unchanged. Discarded: appending both.
- **D2 Rick y Mau facts:** only what is public or generic: online ordering with
  customization, card payment and store pickup, plus web POS, kitchen display
  and backoffice in one Laravel application. No sales, roles, security, fiscal
  or investor details. The rider app is not claimed: the public site sends
  delivery to Glovo and Uber Eats. Authorship is stated as solo development.
- **D3 Calima facts:** from the public site and its README. No case solutions.
- **D4 Sitemap:** each project record owns `updatedAt`; ids, paths and
  `lastmod` derive from the records, and the home date is the latest of its own
  and the projects'. Adding a project becomes one record. Keep the type check on
  indexable paths and keep profile data out of the client bundle. Discarded:
  `@astrojs/sitemap` (new dependency, no reliable `lastmod`) and git dates
  (shallow clones on Vercel).
- **D5 Schema:** keep one JSON-LD object per page. `mainEntity` gains image,
  public URL and keywords. Calima is `VideoGame`; the rest stay `CreativeWork`.
  Discarded: `SoftwareApplication` (Google expects ratings we do not have).
- **D6 AEO:** visible lead "X is ..." under the H1, reused by the description;
  FAQ projects answer states what each project is; visible updated date.
- **D7 Social cards:** new home card per language in the current design; one
  card per project with name, screenshot and author.
- **D8 UI:** lead, date and "View project" in the case hero; stagger only
  between rows revealed together, 160ms at most; month-and-year dates in
  `<time>`. The home H1 copy stays: its font fallback is calibrated to it.
- **D9 llms.txt stays out:** already discarded in `docs/seo-measurement.md`;
  Google ignores it and no major provider confirms using it.

## Units

Serialized: all share the build output and `bun run test`. One `ejecutor` per
unit, then one `revisor`; the next unit starts after the review passes.

- [x] **P-01 Self-maintained sitemap** (D4). `src/lib/site.ts`,
      `src/lib/professional-profile.ts`, output verifier, affected tests.
- [x] **P-02 Rick y Mau and Calima** (D1–D3). Needs P-01. Profile records ES/EN,
      screenshots in `src/assets/projects/`, image maps in
      `ProjectsSection.astro` and `CaseStudyPage.astro`, affected tests.
- [x] **P-03 Search and answers** (D5, D6). Needs P-02. `page-metadata.ts`,
      `profile-faq.ts`, summaries, `CaseStudyPage.astro`, affected tests.
- [x] **P-04 UI** (D8). Needs P-03. `CaseStudyPage.astro`, `PageShell.astro`,
      `ProjectsSection.astro`, `ExperienceSection.astro`, affected tests.
- [x] **P-05 Social cards** (D7). Needs P-02. `scripts/build-social-sources.ts`,
      `public/`, `src/assets/social/`, `HeadSEO.astro` callers, verifier.
- [x] **P-06 Final verification** — orchestrator. Needs all. Every gate, plus
      ES/EN, light/dark, 390px and 1440px screenshots shown to the user.

## Acceptance and validation

- 10 projects in both locales; 26 sitemap URLs, each a built page.
- Every description is 110–160 characters; one H1; no skipped heading levels.
- Case hero at 1440px: no column with more than 200px of empty space.
- Projects section at 390px under 1,800px (was 1,600px with 8 rows).
- No controls under 44px, no text under 12px, no overflow at 375px.
- Strict TDD per unit. Gates: `bun run format:check`, `bun run check`,
  `bun run test`; P-04 and P-06 add `bun run lighthouse:ci`.

## Authorization

- Not included: commits, push, PR, deployment, new dependencies.
- Pre-existing uncommitted changes stay untouched.

## Risks

- Tests pin 8 projects, 22 paths and `/og.jpg`; expectations change first.
- A Rick y Mau screenshot shows third-party brands (Coca-Cola, Glovo, Uber
  Eats) and prices; prefer a crop without them.
- Social platforms cache cards; the new one may take time to appear.

## Result (2026-12-24)

- Gates: format, check, 856 tests, Lighthouse CI 5/5 runs at 100 in the five
  categories, CLS 0.
- Browser audit of the 26 pages at 375, 390 and 1440px: no overflow, no text
  under 12px, one H1, no skipped level, no console error. Hero gap 147px at
  most; projects section 1,752px at 390px; descriptions 128 to 158 characters.
- Not met: the email link inside a sentence of the four terms pages is 20px high
  (acceptance asks for 44px). It existed before this plan and was left as is.
- Open, not blocking: `public/og.avif` (old card) and `public/previews` are
  unused; no test detects a social card that is out of date with its project
  (run `bun run social:build`); a new project still needs its screenshot in two
  image maps; Safari, Firefox and real social previews were not checked.
