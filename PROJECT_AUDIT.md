# PROJECT_AUDIT — RARE OUD platform

Tracking doc for the comprehensive audit/repair mission. This project already
carries an extensive internal QA history — see `docs/pro-readiness/FINAL-REPORT.md`
(Rounds D–G contract matrix, 26 PASS / 5 PARTIAL / 2 OWNER-ACTION) and
`docs/ui-planning/plan/` (locked UI plan v1.0). This doc tracks work from
**this session** on top of that baseline; it does not replace the existing reports.

## Session 1 — 2026-10-28

### Starting state
- 191 modified tracked files + ~140 untracked new files sitting uncommitted,
  implementing an in-progress visual/motion redesign:
  `docs/ui-planning/VISUAL-MOTION-PLAN.md` (V1 motion foundation, V2 icon
  system — both self-reported "complete, stop until approval" for V3),
  plus a broader slice-based UI rebuild (slices A–J) already through
  `docs/ui-planning/plan/FINAL-QA-REPORT.md` (2026-10-14).
- Decision (user): finish and verify this WIP before starting a fresh audit
  cycle, rather than discard or audit around it.

### Baseline checks run against the current working tree
| Check | Result |
|---|---|
| `tsc --noEmit` | PASS, 0 errors |
| `npm run lint` | PASS, 3 pre-existing warnings (unused var, 2× exhaustive-deps), 0 errors |
| `npm run build` | PASS — all 39 routes compiled; sizes close to V2-report baseline (Home 162 kB vs 160 kB reported) |
| `npm run test:week3` | PASS — 58/58 |
| `npm run test:wholesale-security` | PASS — 9/9 |
| `npm run test:d1-axe` (92 scans: AR/EN × 390/1440 × public+admin+trader routes) | Initially 25/92 failed (flaky, different routes each run) → root-caused → **0/92 failed** after fixes |
| Live browser check: home page horizontal overflow (X07–X09, FAIL in the 2026-10-14 FINAL-QA-REPORT) | **Not reproducible** — scrollWidth == clientWidth at 390 and 1440. Already fixed by later slice work; stale finding. |

### Fixed this session
1. **`scripts/d1-axe-full.mjs`** — the axe scan fired after a fixed 500 ms wait,
   which races the new scroll-reveal system (`components/motion/reveal.tsx`,
   IntersectionObserver + staggered CSS transition, up to ~several hundred ms
   for longer lists). Axe would sometimes scan mid-transition and see
   near-invisible text, reported as a `color-contrast` violation — non-
   deterministic, a different set of ~17–25 routes failed each run. Fixed to
   wait for `.ro-reveal-base:not(.is-visible)` to clear (bounded 3 s) before
   scanning. This is a test-reliability fix; no application behavior changed.
2. **`components/storefront/cart-view.tsx`** — the pre-hydration loading
   placeholder for `/cart` was a bare `<div aria-busy aria-label>` with no
   `role`. ARIA forbids `aria-label` on a roleless div, so every single visit
   to `/cart` (not a race — this is the actual initial render before
   `useCart()` hydrates) tripped `aria-prohibited-attr`, a real, reproducible
   a11y bug introduced by this round of work. Fixed by adding `role="status"`.
   Confirmed via direct axe run (node target before fix: `aria-label` on
   `.py-24` div) and by re-running the full suite (now 0/92 failed).

### Known, already-documented, not re-litigated here
From the existing `FINAL-REPORT.md` / Round G notes — still true, not
something this session can fix:
- Storefront Lighthouse medians Home 0.82 / Catalog 0.81 / Product 0.80 vs
  the 0.85 gate (item 2.6 PARTIAL). V2-REPORT shows some improvement
  (catalog 0.99, request 0.87) but home/product still below gate.
- GitHub Actions CI blocked by billing/spending limit (G2) — owner action,
  not an engineering fix.
- OWNER-ACTION items unchanged: real WhatsApp phone pairing, VPS/DNS
  deployment, SVG logo + real photography + legal copy.

### Open decision points (asked the user, not assumed)
- Whether to proceed into **V3** of the motion plan (wiring S1–S9 into real
  storefront pages) — V1/V2 reports both explicitly gate further motion work
  behind owner approval; not started by default.
- Whether to commit the now-verified working tree, and in what batching.

### Files changed this session
- `scripts/d1-axe-full.mjs` (test reliability fix)
- `components/storefront/cart-view.tsx` (real a11y fix)
- `.claude/launch.json` (new — local dev preview config, not app code)
- `PROJECT_AUDIT.md` (this file, new)

---

## Session 2 — 2026-10-28 — Phase One: comprehensive discovery audit

Baseline before this session: working tree clean, 8 commits from Session 1
(`7d0b030`..`9d888ca`), nothing pushed to `origin`. Confirmed clean again
before starting. V3 of the motion plan **not started**, per standing
instruction — all work below stays inside what's already wired up.

### Method
Re-verified every open finding in `docs/pro-readiness/AUDIT.md` (2026-10-18,
"STEP 1" — the most recent item-by-item code audit) against the *current*
code, rather than re-running a fresh audit from scratch, to avoid duplicating
work already on record. Added a live-browser crawl (admin login → dashboard,
AR/EN) and a from-scratch Lighthouse root-cause investigation, neither of
which that Oct 18 audit completed (both were explicitly marked BLOCKED there).

### Most important verified findings

**Already fixed since the Oct 18 audit (re-verified now, not re-reported as open):**
| Oct 18 finding | Current state | Evidence |
|---|---|---|
| V1 P0: BrandWallpaper on admin/trader violates brand plan | Fixed — `grep Wallpaper` in `components/admin/shell.tsx` / `components/trader/shell.tsx` returns nothing now | code |
| V4 P1: raw English enums leak into AR admin activity feed | Fixed — `eventKey` is now explicitly dictionary-mapped (`lib/admin/dashboard.ts:74`, consumed by `eventLabel()` in `activity-feed.tsx`) | code |
| V5 P1: demo data (`Demo Trader`, `DL-DEMO-*`) not hidden from UI | Fixed — both in `lib/admin/ui-hidden.ts` (`HIDDEN_TRADER_NAMES`, `reference.startsWith("DL-DEMO-")`) | code |
| No `rejected` deal status, only `closed` | Fixed — `DEAL_STATUSES` now includes `"rejected"` (`lib/deals/constants.ts`) | code |
| No security headers (CSP/HSTS/X-Frame/etc.) | Fixed — `next.config.ts` `headers()` + CSP nonce via `middleware.ts` (this was Round G1's work) | code + curl response headers |
| No login rate limit/lockout | Fixed — `lib/auth/rate-limit.ts`, 5 failures / 15 min window / 15 min lockout, scoped by role+identity | code |
| No magic-byte upload validation (MIME-only) | Fixed — `detectMediaMagic()` in `lib/catalog/images.ts`, rejects type mismatches | code |
| No `/api/health` endpoint | Fixed — `/api/health` and `/api/ready` both exist and build | build route list |
| axe/Lighthouse never run | No longer true — both run in this session (see below) | this session |

**Confirmed still true / newly found:**

1. **[SECURITY-HIGH, confirmed, NOT fixed] `zod` has an active high-severity DoS advisory.**
   `npm audit`: `zod <4.6.6` — GHSA-mrhx-c7xc-m3w5, CVSS 7.5, CWE-770 (memory
   exhaustion validating oversized constrained collections). `package.json`
   pins `zod: ^3.24.2`, a **direct production dependency** used for all
   input validation (`lib/validation/schemas.ts` and every service layer —
   retail/wholesale/deal — including unauthenticated storefront submission
   paths). Fix requires zod 3→4, which `npm` flags `isSemVerMajor: true` —
   a breaking change touching every schema file in the codebase. **Not
   attempted this session** — this is a major-migration-risk item requiring
   explicit authorization, not a "small independently verifiable batch."
   The other 9 high-severity `npm audit` findings (`lighthouse`,
   `puppeteer-core`, `extract-zip`, `basic-ftp`, `proxy-agent`, etc.) are all
   transitively rooted in `lighthouse`/`puppeteer-core` — devDependencies
   used only by local perf-test scripts, never shipped to the running app;
   lower real-world risk, but not yet cleaned up either.
2. **[PERF, confirmed + fixed, see below] Dead LCP preload on the home hero.**
3. **[PERF, confirmed, NOT fixed] CLS instability newly exposed on home** (see below).
4. Lighthouse storefront perf gate (0.85) — still below gate, as previously
   documented, but the local measurement environment turned out to be too
   noisy for a trustworthy median (see Lighthouse section).
5. `docs/pro-readiness/AUDIT.md`'s remaining open items (SQLite note is now
   stale — `FINAL-REPORT.md` already confirms Postgres merged; daily backup
   and 8.3 wholesale shipping fields are both already marked PASS in the more
   recent `FINAL-REPORT.md` — Oct 18 audit itself is the stale document here,
   not the app) were cross-checked against `FINAL-REPORT.md` and are not
   repeated as open findings.
6. Live admin crawl (login → dashboard, production build, port 3001): clean
   console, zero errors, correct KPI tiles, correct locale-aware greeting.
   One dev-server-only false alarm investigated and ruled out (see below).

### Lighthouse / LCP investigation (mission-requested deep dive)

**Exact conditions:** `scripts/e1-lh-budget.mjs`, mobile form factor,
simulated throttling, 5 runs/route, against a freshly built `next build` +
`next start` on port 3001 (not dev mode). Routes: home, catalog, product,
request (hard gate 0.85), admin-home, trader-home (soft gate).

**Root cause found and fixed:** `components/brand/hero-lcp-preload.tsx`
preloaded `/brand/hero-oud-atelier-f-e1.webp` (the raw file, 43 KB) with
`fetchPriority="high"`, but the actual `<Image>` in
`components/brand/hero-oud-field.tsx` (the real LCP element) is served by
`next/image` through `/_next/image?url=...&w=640&q=70` (21.6 KB) — a
**completely different URL**. Confirmed via `network-requests` audit: both
URLs were fetched as separate, unrelated requests. The preload was dead
weight; the real LCP image was only discovered once React hydrated and
resolved the component's `srcset`, consistent with the measured gap
(FCP 2.1s vs LCP 4.9s, LCP sub-score 0.29 on the pre-fix baseline). Fixed by
building the preload href as the exact `/_next/image` URL the component
requests. Single-run, post-fix measurements: LCP 2.7–3.9s (down from the
4.9s baseline every time it was re-measured), FCP as low as 1.2s (from 2.1s).

**Second, smaller fix on the same element:** the hero's entrance animation
(`@keyframes ro-oud-enter` in `app/globals.css`) animated `filter:
brightness(...)`, which the project's own `VISUAL-MOTION-PLAN.md` §3.4 rule
1 explicitly restricts ("animate only `transform` and `opacity`"). Changed
to animate `opacity` instead. This does not affect layout geometry and is
unrelated to the CLS finding below (verified by reasoning: neither `filter`
nor `opacity` affects box dimensions).

**New finding, NOT fixed — flagged, not guessed at:** once the preload fix
made the hero image load much faster, Cumulative Layout Shift on home
became measurably unstable — 0 (clean) in some runs, 0.8–0.9 (severe) in
others, non-deterministic across 5+ repeated runs. This strongly suggests a
**pre-existing** layout-shift source (prime suspect: the four Arabic/Latin
display fonts all use `font-display: swap` in `app/layout.tsx`, a very
common CLS cause) that was previously masked because the slow hero image
arrival pushed it outside Lighthouse's CLS scoring window — i.e., making
the image fast *exposed* a bug that was already there, rather than causing
a new one. Lighthouse's own root-cause gatherers
(`layout-shift-elements`, `layout-shifts`) errored in this environment
(`RootCauses` / `frame_sequence` exception — a Lighthouse/Chrome
version-compat bug here, not an app bug), and a manual
`PerformanceObserver({type:'layout-shift'})` check in an unthrottled real
browser captured zero shifts (the bug appears to need CPU throttling to
reproduce, consistent with a timing race). **Per the mission's explicit
instruction not to optimize blindly: this was not patched speculatively.**
Flagged as the top follow-up item — needs either a working Lighthouse trace
gatherer (different Chrome/Lighthouse version, or a CI run) or manual
CPU-throttled DevTools profiling to pin the exact element.

**Measurement-environment caveat (important, do not over-read any single
Lighthouth number from this machine):** repeated runs of the *same* build
swung wildly — admin-home 0.93 → 0.99, request 0.90 → 0.83, home scored
0.95, 0.68, 0.64, and 0.81 across different single-route runs minutes apart.
This machine was concurrently running Docker Desktop plus several unrelated
containers (visible in `docker ps`: ERPNext, Grafana/Loki/Tempo, n8n,
Postgres/Redis instances for other projects) started before this session,
plus the browser pane and this CLI session itself. That matches the
project's own prior conclusion (Round G) that authoritative Lighthouse
numbers should come from CI on a clean runner, not this workstation — CI is
currently blocked on the GitHub billing issue (owner action, unchanged).
**Do not treat any single local Lighthouse score in this project's history,
including the ones in this session, as a reliable pass/fail signal** — only
the relative, repeated-measurement finding (dead preload → real fix) is
trustworthy from this environment.

### Live-browser verification notes

- One hydration-mismatch console warning on `/cart` was investigated and
  **ruled out as a Next.js dev-server/Fast-Refresh artifact**, not a real
  bug: `curl`-ing the raw server HTML confirmed `role="status"` was present
  both before and after a clean dev-server restart; the same page loaded
  against a fresh `next build` + `next start` produced **zero console
  errors**. Root cause: editing a `"use client"` component mid-session can
  leave Fast Refresh's HMR state briefly inconsistent with a fresh SSR
  response. Not a defect to fix.
- One apparent "default locale is English, not Arabic" anomaly was
  investigated and **ruled out**: caused by a `ro_locale=en` cookie left
  over from this session's own earlier testing on a different port (cookies
  are host-scoped, not port-scoped, so `:3000` and `:3001` on `localhost`
  share a cookie jar). Clearing cookies and re-testing confirmed the real
  default is Arabic, as documented (`defaultLocale = "ar"` in
  `lib/i18n/config.ts`, confirmed via `getRequestLocale()` fallback logic).

### Fixed this session
1. `components/brand/hero-lcp-preload.tsx` — preload URL now matches the
   actual `next/image`-requested URL (was preloading an unused resource).
2. `app/globals.css` — `@keyframes ro-oud-enter` animates `opacity` instead
   of `filter`, per the project's own motion rules.

### Not fixed, flagged for explicit follow-up (priority order)
1. **zod high-severity DoS advisory** (production dependency, major-version
   fix, needs authorization before touching — see above).
2. **CLS instability on home**, newly exposed, root cause not yet isolated
   (needs working Lighthouse tooling or manual CPU-throttled profiling).
3. Lower-severity `npm audit` findings rooted in `lighthouse`/`puppeteer-core`
   devDependencies (9 high, transitively — not shipped to production).
4. Previously known, unchanged: storefront Lighthouse gate, GitHub billing
   block on CI, WhatsApp live session / VPS deploy / brand asset OWNER-ACTIONs.

### Tests executed this session (Phase One)
| Check | Result |
|---|---|
| `tsc --noEmit` | PASS |
| `npm run lint` | PASS (3 pre-existing warnings, same as Session 1) |
| `npm run build` | PASS (after both fixes) |
| `npm run test:week3` | PASS 58/58 |
| `npm run test:wholesale-security` | PASS 9/9 |
| `npm run test:d1-axe` (92 scans) | PASS 0/92 failed (re-confirmed after hero changes). One intermediate background run reported "67 failed" with `ERR_CONNECTION_REFUSED` errors — invalid, caused by stopping the preview dev server mid-run while that background job was still hitting it; not a regression. Re-ran clean with the server left untouched. |
| `npm run test:lh-budget` (5 runs × 6 routes) | Ran twice (before/after); see noise caveat above — not a clean signal this session |
| `npm audit --audit-level=high` | 12 vulnerabilities (2 low, 10 high) — see zod finding above |
| Live browser crawl: admin login + dashboard (prod build) | PASS, 0 console errors |
| Live browser crawl: home, catalog (dev + prod) | PASS, 0 console errors, no horizontal overflow at 390/1440 |

### Files changed this session
- `components/brand/hero-lcp-preload.tsx` (real perf fix)
- `app/globals.css` (motion-rule compliance fix, same hero component)
- `docs/pro-readiness/LIGHTHOUSE.json` (regenerated by `test:lh-budget`)
- `PROJECT_AUDIT.md` (this entry)

---

## Session 3 — 2026-10-28 — Comprehensive Product Excellence Plan (planning phase, no code changes)

Produced a full, approval-gated improvement plan per owner request, covering design research,
design system validation, page blueprints, visual prototypes, functional/business decisions,
security/ops remediation, test strategy, and a WP0–WP13 roadmap. **Zero application code, schema,
or business behavior changed** — working tree confirmed identical to Session 2's end state except
for new documentation.

Full package: `docs/excellence-plan/00-INDEX.md` and its linked documents. Headline finding: 13 of
~16 previously-open audit items are already fixed in code (mostly from Sessions 1–2); remaining
open items are the zod CVE (WP0-B1), the CLS regression (WP0-B2), three beyond-contract features
needing owner acknowledgment (not a code fix), and the already-tracked owner-action items.

One factual correction recorded: the mission brief assumed SQLite is the current database; the
database has in fact been PostgreSQL 16 since Round D2 (already merged, already approved, not a
new decision) — see `docs/excellence-plan/08-SECURITY-AND-OPERATIONS.md`.

This phase stops at the WP5 approval gate. No further work proceeds until the owner reviews
`docs/excellence-plan/` and approves.

---

## Session 4 — 2026-10-28 — Execution: Track A (security), Track D (perf), Track C (verified)

Owner explicitly approved the plan and authorized implementation beyond WP5. This session executed
the highest-priority, well-scoped items. Full detail and evidence in `docs/excellence-plan/`
(updated); summary here.

### Track A — zod 3→4 migration (WP10, done)

Inventory: exactly one file imports `zod` directly (`lib/validation/schemas.ts`), six consumers,
all via the identical narrow pattern (`.safeParse` + `.error.issues[0]?.message`). Bumped
`zod@^3.24.2` → `^4.6.7`. Verification: `tsc` clean, `build` clean, `test:week3` 58/58,
`test:wholesale-security` 9/9, `test:f5-action-contracts` 16/16, plus a dedicated 20-case smoke
test (not committed, throwaway) covering every schema's success/failure paths, `superRefine`
custom issues, and `preprocess` chains — 20/20, zero regressions. `npm audit`: the app's own zod
no longer appears as a direct finding; one transitive zod remains via `puppeteer-core`/
`chromium-bidi` (devDependency, not shipped, documented, low-priority optional cleanup).
Live browser re-verification post-migration: admin login → dashboard, zero console errors.
Commit `b629cfd`.

### Track D — homepage CLS investigation (WP11, root-caused + partial fix)

Lighthouse's own trace gatherers error in this environment (confirmed again). Built a direct
CDP + native `PerformanceObserver` profiler instead, connected to the exact Chrome instance
`chrome-launcher`/Lighthouse itself spawns. **Finding: the dominant reported shift (~1.0 of a
measured ~1.17) was the `<html>` root element resizing from a small default window to its final
size mid-measurement — a test-harness artifact** (Chrome launching without an explicit window
size, racing against Lighthouse's `screenEmulation` CDP call), **not an application defect.**
Fixed by pinning `--window-size=390,844` in `scripts/d4-lh-once.mjs`. With the window-size race
eliminated and the viewport set before any navigation, true native-browser CLS measured 0 in 5/6
runs and 0.086 in 1/6 — both within the ≤0.1 "good" budget. Honest residual: Lighthouse's own
reported score (run through its full pipeline) still shows some flakiness post-fix (2/3 clean,
1/3 still read 0.913) — a secondary timing sensitivity inside Lighthouse's own sequencing that
this fix can't reach from outside the library. Recommendation: trust the direct
`PerformanceObserver` measurement (consistently healthy) over any single local Lighthouse run.
Previously-fixed LCP (Session 2, dead preload) re-verified intact throughout: 2.6–3.4s across
every run. Commit `565b3cc`.

### Track C — RoListCard consolidation: verified already substantially implemented, not rebuilt

Before forcing the `RoListCard` prototype into production, checked the real current architecture
(per instruction: "if a roadmap item is already correctly implemented... record the evidence and
move on"). **Finding: trader and admin already share one visual foundation** — the `ro-portal-card`
CSS utility class, used consistently across 28 files spanning `components/trader/deal-card.tsx`,
`components/admin/list-record-card.tsx`, `action-queue.tsx`, `activity-feed.tsx`,
`connection-card.tsx`, `dashboard-aside.tsx`, `manage-hub.tsx`, and more. `DealCard` is already
reused directly across trader deals, trader home, *and* trader wholesale requests — wholesale was
never a separate implementation. Admin's `AdminRecordCard` is the established mobile fallback for
every `DataTable` usage. Only the storefront catalog `ProductCard` is visually distinct from these,
correctly so — it's an image-led merchandising card (hover-swap gallery, quick-add, compare-at
pricing) with a fundamentally different job than an operational record row, exactly the kind of
difference the mandate said to preserve, not flatten.

**Conclusion: no `RoListCard` component was built into the application.** The original WP3 proposal
was based on a surface-level read of four page types without checking the shared CSS layer
underneath; the real architecture already achieves the same goal (one consistent visual language,
purpose-fit components) through a better mechanism (a shared token class + focused components)
than the single-component-with-many-variants approach the plan proposed. Building it anyway would
have meant discarding working, tested components for a redundant abstraction — directly against
instruction. Live-verified via browser: admin dashboard record cards render correctly, consistent
with the trader portal's own cards, zero console errors. No commit — no code change was warranted.

### Full regression re-run after all Session 4 changes

| Check | Result |
|---|---|
| `tsc --noEmit` | PASS |
| `npm run build` | PASS |
| `test:week3` | PASS 58/58 |
| `test:wholesale-security` | PASS 9/9 |
| `test:d1-axe` (92 scans) | PASS 0/92 failed |
| Live browser: admin login → dashboard (zod-migrated build) | PASS, 0 console errors |

### Not done this session — honest accounting against the full mandate

Given the scope of the full mandate (every roadmap track, every route, full release-readiness),
this session prioritized the highest-severity/highest-confidence items (security CVE, measured
perf regression, and verifying rather than blindly rebuilding the design-system item) over breadth.
**Not done:** WP6 storefront visual redesign work beyond what Sessions 1–2 already shipped (no
further UI changes were identified as *necessary* — see Track C finding above); full route-by-route
state verification (loading/empty/error/success) beyond what's already spot-checked; WP12
(deployment — owner-gated); WP13 (WhatsApp — explicitly deferred). These remain open; see the
roadmap for sequencing.

---

## Session 5 — 2026-10-28 — Real UI/UX implementation pass (skills-driven)

Per owner instruction: implementation, not another audit. Consulted the `frontend-design` skill
(general calibration — confirmed not the operative source here) and, more usefully, the project's
**own** binding design rules (`.cursor/rules/rareoud-ui.mdc`, `docs/ui/01_DESIGN_SYSTEM.md`), which
contain a 10-item diagnosis checklist from an earlier audit round. Tested each against the live
app rather than trusting the old report.

**Finding:** 9 of 10 diagnosed issues already fixed (Session 1's admin work — command palette,
sparkline, dashboard-aside, full-ink sidebar). **One genuine, still-live defect found and fixed:**
admin dashboard's main grid (`ActionQueue` col-span-7 + `DashboardAside` col-span-5) had no
`align-items` override; CSS Grid's default `stretch` forced the much-shorter `DashboardAside` to
match `ActionQueue`'s height, leaving one card rendered as a mostly-empty box up to 573px tall.
Fixed with `items-start` (`app/admin/(protected)/page.tsx`). Verified via direct DOM measurement
(not screenshot alone) at 900px and 1440px: aside height 573px (broken) → 360px (natural) at both
widths, both panels top-aligned in the shared row. Commit `767db91`.

Checked two visually-similar patterns for the same bug class and confirmed **both are correctly,
deliberately built** — not touched: trader home's 6/6 grid (`items-stretch` + explicit `flex-1` on
both sides' inner content — intentional balanced panels, labeled "TR-02 desktop: waiting + tasks
balanced 6/6" in a comment) and product detail's info column (`self-start` + `sticky` — standard
PDP pattern). Recording this is as important as the fix itself: it proves the check was real, not
a search-and-replace of every `grid` in the codebase.

**Tooling note:** found and worked around a real limitation — the browser pane's screenshot tool
does not reliably capture content at a scroll position reached via `window.scrollTo()`; a position
with verified real DOM content rendered as a completely blank screenshot. Cross-checked everything
visually ambiguous against exact DOM `getBoundingClientRect()` measurements instead of trusting
screenshots alone, and explicitly avoided shipping a second "fix" based on that artifact.

### Tests executed and results
| Check | Result |
|---|---|
| `tsc --noEmit` | PASS |
| `npm run lint` | PASS (3 pre-existing warnings, unrelated) |
| `test:week3` | PASS 58/58 |
| `test:d1-axe` (92 scans) | PASS 0/92 failed — re-confirmed after the grid fix |
| Live browser: admin dashboard, 900px + 1440px | PASS, fix confirmed via DOM measurement |
| Live browser: homepage, 390px / 768px / 1440px, Arabic RTL | PASS, no overflow, hero/nav/principles render correctly |

### Remaining this track
Full route-by-route visual pass not yet done this session (catalog, product, cart, trader
deals/wholesale, every admin table) — this session prioritized depth (find, correctly fix, and
verify one real bug, plus rule out two near-misses) over breadth, consistent with "small, verified
implementation cycles." Continuing to the next route.

### Files changed this session
- `app/admin/(protected)/page.tsx` (real layout fix)
- `docs/pro-readiness/AXE-RESULTS.json` (regenerated)
- `PROJECT_AUDIT.md` (this entry)

---

## Session 6 — 2026-10-30 — REMAINING-PLAN.md Phase 0 + Phase 1

Phase 0 (safety net) and Phase 1 (security gaps) executed per
`docs/ui-planning/REMAINING-PLAN.md` on branch `feat/port-lab-to-real` then
`phase/01-security`. Full reports live in this session's chat log; summary here
for future sessions.

**Phase 0:** committed and pushed Cursor's uncommitted port work (9 commits),
reconciled the `20261029160000_brokerage_request_photos` migration (proved no
drift, `migrate resolve --applied`, proved the migration SQL on a disposable
fresh database), cleaned 12 leftover E2E test rows, made
`scripts/brokerage-lifecycle-e2e.ts` self-cleaning + added the CANCELLED
scenario, added the AR/EN dictionary-keys section to `BROKERAGE-SPEC.md`.
Push initially failed twice with a mid-transfer HTTPS connection reset on the
~77MB/55-commit payload (not a credential or file-size issue) — resolved by
splitting the push into two smaller transfers.

**Phase 1:** AUDIT-2026-10-30.md's C-1 and C-2 findings fixed and verified live:
- **C-1 (brokerage photos unauthenticated):** moved storage from
  `public/uploads/brokerage` to `storage/uploads/brokerage` (outside the web
  root, gitignored), added `app/api/media/brokerage/[requestId]/[file]/route.ts`
  (session + ownership check, strict filename validation, path-traversal
  guard, 404 never 403). Verified with a real HTTP test against the running
  dev server (`scripts/brokerage-media-security-checks.ts`, 9/9 passed:
  unauthenticated/wrong-trader/traversal → 404, owner/admin → 200).
- **C-2 (no forced password change):** additive migration
  (`mustChangePassword`, `passwordChangedAt` on `AdminUser` and
  `TraderAccount`), server-enforced via `requireAdminSession`/
  `requireTraderSession` (DB-authoritative, not just the JWT claim) plus a
  middleware redirect, a `pwv` JWT claim that invalidates sessions on other
  devices the moment a password changes, `/admin/force-password-change` and
  `/trader/force-password-change` screens, an admin "reset trader password"
  action, and the same `ChangePasswordForm` reused in profile/security.
  Verified live end-to-end in both AR and EN (reset → forced screen → change
  → access restored → old temp password confirmed rejected).
- Security sweep: extended login rate-limiting to the two new change-password
  actions; confirmed `next.config.ts` + `middleware.ts`/`lib/security/csp.ts`
  already carry a full header set (CSP with per-request nonce, X-Frame-Options,
  X-Content-Type-Options, Referrer-Policy, Permissions-Policy, HSTS in prod) —
  nothing missing, nothing changed there.

**Gap found, not fixed (out of scope for Phase 1 — recorded per CLAUDE.md):**
the dev database has 7 leftover test trader accounts
(`f5-trader-a@rareoud.local`, `f5-trader-b@rareoud.local`, four
`e2e-trader-*@rareoud.test`, `e2e-foreign-trader@rareoud.test`) left behind by
`scripts/f5-security-checks.ts` and other e2e scripts that, unlike
`brokerage-lifecycle-e2e.ts` (fixed in Phase 0 this session), don't delete
their own rows. Low impact (dev DB only, doesn't affect production data or
security), but should be fixed the same way before Phase 2's broader
regression runs accumulate more of them.

### Tests executed and results
| Check | Result |
|---|---|
| `tsc --noEmit` | PASS |
| `next lint` | PASS (4 pre-existing warnings, unrelated) |
| `npm run build` | PASS (clean, all routes) |
| `check:i18n` | PASS — 1080 string keys match AR/EN |
| `test:week3` | PASS 58/58 |
| `test:wholesale-security` | PASS |
| `test:brokerage-media-security` (new) | PASS 9/9, live HTTP against dev server |
| `brokerage-lifecycle-e2e.ts` | PASS, self-cleaning confirmed |
| Live browser: reset → forced change → access restored, AR | PASS |
| Live browser: reset → forced change → access restored, EN | PASS |
| Live browser: old temp password rejected after change | PASS |

### Files changed this session
Commits `3b19c3b`, `52f65c3`, `4df5128`, `c7ff622` on `phase/01-security`
(branched from `feat/port-lab-to-real` at `ae819db`) — see commit messages for
the full file list per commit.

## Session note — 2026-10-31 — WhatsApp number survival (owner constraint)

**Owner:** Official WhatsApp Business / Cloud API is blocked; product must stay
on unofficial linked-device (Baileys). **#1 priority:** avoid phone number ban.

Recorded as standing rule in
`docs/ui-planning/DECISIONS-ADDENDUM.md` (section “WhatsApp number survival”).
Do **not** swap stack to Mid Auto `whatsapp-web.js`.

**Shipped (code only, kill switch still off):** `lib/whatsapp/outbound-safety.ts`
wired into enqueue + `dispatchOutboundMessage` (before claim); tunables in
`.env.example` / `ENV-REFERENCE`; gate `npm run test:whatsapp-outbound-safety`.

**STOP until separate owner OK:** no QR scan; no
`WHATSAPP_OUTBOUND_ENABLED=true`.

## Session note — 2026-10-31 — WhatsApp desk parity (code)

Built human desk features on Baileys (no live enable): typed media inbound/
outbound, private `storage/uploads/whatsapp`, admin media API, CRM
`customerId`/`traderId` + phone suggestions, brokerage request link type.
Migration `20261031170000_whatsapp_desk_media_crm` additive — apply when
Postgres is reachable. Kill switch remains off.

## Session note — 2026-11-01 — Admin + Trader VISION program (started)

Owner approved VISION-first plan (dark luxury + stronger motion; Framer/`motion`
allowed; trader tabs = 5 with Brokerage replacing Offers). Shipped foundation:
`rareoud-ui.mdc` authority update; dark `data-theme` tokens + `PortalTheme`;
shells on Sonner-only toasts + `LazyMotion`; login ceremony MotionProvider;
admin sidebar user collapse + h-16; trader 5-tab shell; unsaved guards + empty
CTAs on admin ops; wholesale/brokerage drafts; brokerage list/detail dict i18n;
home per-block errors. Evidence:
`docs/ui-planning/evidence/phase-vision-admin-trader.md`. Further depth
(charts choreography, inbox a11y English aria, full axe matrix) continues
under the same plan acceptance gates.

## Session note — 2026-11-01 — VPS deploy (isolated + media)

Owner approved plan `rareoud_vps_deploy_9c2a49cf`. Live on Hostinger VPS
`72.62.155.198` beside Tenegta — **Tenegta untouched**.

| Layer | Location |
|---|---|
| Code | `/srv/rareoud` |
| Data | `/var/lib/rareoud/{media,wa-auth,pg,backups}` |
| Compose | project `rare-oud-prod`, network `rareoud` |
| Edge | host nginx → `127.0.0.1:3010` |
| Public | `https://rareoud.com` (LE cert to 2027-01-30) |

DNS: use Hostinger **dns-parking** NS (`ns1`/`ns2.dns-parking.com`) — not
`ns1.hostinger.com` (those refuse customer zones). A `@` → VPS IP; `www` CNAME.

WhatsApp kill switches remain off (`CONNECT_ON_START=false`,
`OUTBOUND_ENABLED=false`). Worker idle / no session files.

Verified: public smoke 200 on `/`, `/api/health`, `/api/ready`, `/catalog`,
login pages; `https://tenegta.com` + `mail.tenegta.com` OK; daily backups
writing under `/var/lib/rareoud/backups`; hourly disk alert cron
(`/usr/local/sbin/rareoud-disk-alert.sh`, gate free &lt;40GB / media ≥75%/90%).

**Still owner-gated:** live WhatsApp QR/outbound; Object Storage; do not run
`docker compose down -v` on this host.

## Session note — 2026-11-05 — Contract 7.1 closed + Section 07 client report

Closed **7.1 Encryption & Secure Storage** within contract scope (app-layer
sensitive credentials + TLS; field-level Postgres PII still out of scope):

- Gate: `npm run test:security-storage` (`scripts/security-storage-gate.mjs`)
- Docs: `docs/security/ENCRYPTION-AND-STORAGE.md`, `ASVS-L2.md` (TOTP marked shipped)
- `.env.production.example` documents `WHATSAPP_AUTH_KEY` (WA connect/outbound still false)
- Client AR delivery: `docs/client-report/SECTION-07-CLIENT-DELIVERY-AR.md`
- Matrix: FINAL-REPORT + DELIVERY-VS-CONTRACT — **7.1–7.5 PASS**; **9.1 live WhatsApp** remains the open owner gate

`npm run report:counts` after matrix edit: PASS 30 · PARTIAL 3 · OWNER-ACTION 0.

## 2026-11-14 — Wholesale test round 1 (findings)
Fixed (6ddebdf): `WH-YYYY-NNNN` reference collided in a real test run (9000 values, no retry) → now `WH-YYYY-XXXXXX` (crypto, 5 retries); admin now gets a live toast on new wholesale request / quote accepted / declined.
Open (not fixed, awaiting owner direction):
1. Admin wholesale detail: "Operations" (the quote/transition controls) sits below the shipping card — primary action is buried; same stage-gating as retail (show only what applies) is advisable.
2. Admin wholesale detail: the "تتبّع الشحنة" button in the shipping card has no handler (dead button); shipping fields show even before confirmation.
3. Trader is notified in-portal only (`notifyTrader`); no WhatsApp message to the trader on quote / status change (retail has this). Needs owner decision.
4. No admin ops-alert entry for wholesale (dashboard queue only).
Not yet covered: full UI walk-through with browser (trader create → admin quote → accept → handoff), deals track.

## 2026-11-14 — Deals test round 1 (findings)
Fixed (6a5457f + label): `DP-YYYY-NNNN` reference (4 digits, Math.random, no retry) → `DP-YYYY-XXXXXX` crypto + retry; admin live toast on new deal / trader reply / accept / reject / close; trader now told in platform inbox + WhatsApp on admin accept/reject/close/counter and payment confirmation (`lib/trader/notify-channels.ts`); trader deal page label "الإجمالي" for a unit-price field → "السعر المقترح". New check: `npm run test:deals-flow` (8 pass).
Verified in browser (local): trader creates non-catalog deal (3-step wizard) → admin sees it → admin accept (confirm dialog) → awaiting_payment card with "confirm payment" action.
Open (awaiting owner direction):
1. Unclear whether `proposedPrice` is per-unit or total (form label "السعر (مطلوب)"); admin card says "الشروط التجارية الحالية". Decide and label consistently.
2. Admin awaiting_payment view repeats the commercial terms twice (payment card + details card).
3. Admin deal reply form lists all five actions at once (continue/counter/accept/reject/close); stage-gating like wholesale/retail would reduce confusion.
4. Payment-confirm step not clicked in browser (covered by service check).

## 2026-11-15 — Wholesale phased fulfilment
Added (additive migrations 20261115100000/100100, backfill grandfathers already-confirmed rows): after "confirmed" the request moves through phases awaiting_trader → payment → shipping → ready_to_complete (`wholesalePhase`). Rules enforced server-side: admin cannot confirm a quotation (only the trader can); invoice/shipping/complete require the previous phase; tracking number optional; payment confirm requires an issued invoice. Trader chooses to confirm via platform or WhatsApp; admin sends the invoice link into the trader chat (platform + WhatsApp) in one click; trader "I have paid" notice; public invoice `/wholesale-invoice/<token>`. `npm run test:wholesale-phases` (21 checks).
Open: invoice is a print-to-PDF page + link in chat (no server-generated PDF attachment); decide if a real PDF file attachment is wanted (needs a PDF library).

## 2026-11-15 — Stock + deals phased follow-up
Added (additive migrations 20261115120000_product_stock, 20261115140000_deal_phases): per-product `stockQuantity` (null = untracked) reserved atomically on retail/wholesale request creation, released on cancel; sold out → availability unavailable; low-stock/out alerts (live toast + alerts panel + warning on product page and list column); trader picker and request errors show the available number. Deals: model number optional; price counters by either side with turn-based accept (you cannot accept your own offer); after acceptance deals follow invoice → payment (trader reports via platform or WhatsApp) → shipping (tracking optional) → completion, with a public `/deal-invoice/<token>`; deal price is treated as UNIT price × quantity in the new UI. `npm run test:stock` (11), `test:deals-flow` (20).
Open: deals no longer expose a dedicated "payment_confirmed" terminal state in the UI — completion is `completedAt` on a payment_confirmed deal; dashboards counting `payment_confirmed` still include completed deals.

## 2026-11-15 — Brokerage rebuilt (payment last, photo stage, inspection table)
Additive migrations 20261115170000_brokerage_photo_requests, 20261115180000_brokerage_payment_last. New order: SUBMITTED → ACCEPTED → INSPECTION_SCHEDULED → INSPECTED → PURCHASED → AWAITING_PAYMENT (invoice) → PAYMENT_CONFIRMED → SHIPPED → DELIVERED → CLOSED. Requests created under the old payment-first order keep working (legacy transitions kept). Gating enforced in the service (date before scheduling, report before INSPECTED, purchase + payment + carrier before SHIPPED, invoice before payment confirmation; tracking optional). Photo stage: admin asks for specific photos, trader uploads via drag&drop uploader (12 per batch, 30 per request) or sends extras; live toast + timeline. Inspection report = animated scored table + grade ring (`checklist` column now holds JSON rows; old free-text reports still render). Reference BR-YYYY-XXXXXX. Trader notified on platform + WhatsApp at every admin step; public `/brokerage-invoice/<token>`. `npm run test:brokerage-flow` (21).
Open: brokerage list pages (admin/trader) were not restyled in this slice; the old `brokerage-admin-panel.tsx` is now unused and can be deleted; `test:brokerage-media-security` needs a running server (unchanged).

## 2026-11-22 — State check of uncommitted `shipping/phase-2` work (Nov 15–19)
Uncommitted on top of `80a08a2`: ~140 modified + ~100 new source files. Contents: hidden admin sign-in (`/admin/login` → 404, real path `/e/<ADMIN_LOGIN_KEY>`), token-gated client copy-review page (`/r/copy/<token>`), `/uploads` served via `/api/media` + nginx alias, product media studio slots, offer cover image, brokerage inspection approval + SYP price + inspection studio, deal destination country / governorate area, trader self-confirm payment + close on deals, storefront redesign (OudFolio, page-stage, editorial bands, destination flow), `/lab/hero` art lab (gsap, lenis, wavesurfer.js added). Five additive migrations (20261115200000 … 20261116150000), all `ADD COLUMN` / `CREATE INDEX`. Deploy scripts `apply-admin-gate.sh`, `apply-nov16-batch.sh`, `apply-media-images.sh` indicate parts of this were deployed from uncommitted code.
Verified: `tsc --noEmit` clean; `next lint` 0 errors (26 warnings); `test:wholesale-security`, `test:security-storage`, `test:stock` (11), `test:brokerage-flow` (21), `test:wholesale-phases` (21), `test:d2-restore` pass.
Fixed this session (tests only, plus one a11y attribute): `test:week3` was already red at HEAD (counter-offer price change + invoice-before-payment from d9bd3ad) and now also needed `destinationCountry`/`quantity`, plus the storefront hiding `reg-gate-*` fixtures → assertions updated, 63 pass. `test:deals-flow` needed an actor on `adminCompleteDeal` → 20 pass. `test:d1-axe` visited `/admin/login` (now 404) → maps to `/e/<key>` with the key redacted in AXE-RESULTS.json; waits for entrance animations to settle (contrast flakes); hero logo `div` got `role="img"` (aria-prohibited-attr).
Open (awaiting owner direction):
1. Orphaned code: `components/storefront/flagship/*` (9 scenes, superseded on Nov 19 by OudFolio home), `home/home-scroll-story.tsx`, `home/story-chapters.tsx`, `lib/lab/oud-art/palette.ts`. `docs/storefront/FLAGSHIP-DELIVERY.md` still says the home page uses the flagship stack — it does not. Keep or delete?
2. `lib/offers/service.ts` hides storefront offers by content heuristics (title contains «تجريب», summary contains "must publish", …) — could hide a real offer; safer to clean the fixture rows and keep only slug prefixes.
3. `docs/storefront/HOME-STORYBOARD.md` says "no code before owner approval" while story-chapters code exists (unused).
4. Production may be running code that is not in git until this work is committed.

### 2026-11-22 — Support engineer package (uncommitted, branch `storefront/storytelling`)
- **Schema (additive only):** migration `20261122120000_staff_roles_pay_channel`, which adds:
  - `AdminUser.role` (`owner`/`admin`/`support`, default `admin`; the earliest admin becomes the owner);
  - `StaffSubscription`, `StaffPayment` (unique per month), `StaffMessage`, `StaffChannelRead`.
- **Admin pages:**
  - `/admin/team`: role column and an owner-only role switch. The last owner cannot be demoted. Owner-only "new staff account" with a one-time temporary password; the new user must change the password at first sign-in.
  - `/admin/team/staff` (owner-only, checked server-side): retainer (default 125 USD/month), month status (paid/due/overdue/upcoming), payment record and history. Record-keeping only — no online payment.
  - `/admin/channel`: team thread with note/issue/done types, unread badge in the sidebar, refresh every 20 s.
  - All changes write audit rows: `staff.create`, `staff.role`, `staff.subscription`, `staff.payment`.
- **Recovery tool:** `scripts/admin-reset-password.ts`. It issues a temporary password, signs the account out everywhere and writes an audit row. Before this, a locked-out admin had no path back in.
- **SEO:** optional `GOOGLE_SITE_VERIFICATION` / `BING_SITE_VERIFICATION` meta tags; `/shipping` added to the sitemap.
- **Docs:** `docs/support/` (Arabic handbook: role and access, routines, platform map, scenario playbooks, SEO, reply templates).
- **Checks:**
  - tsc OK; lint OK on changed files;
  - week3 63/63; wholesale-security OK; security-storage OK;
  - new `test:staff` 22/22;
  - d1-axe 104/104 with admin login (new pages added to the run).
- **Open gaps:**
  - `check:i18n` ternary ratchet already fails before this work (≈189 > baseline 53, mostly storefront/admin code from earlier rounds). Impact: low. Effort: medium (move strings to the dictionary).
  - No customer-data export button for privacy requests. Impact: medium. Effort: small.
  - Support copy lives in `lib/staff/copy.ts`, not in `dictionaries.ts`.

### 2026-11-22 (later) — Role model reversed: the developer company manages accounts; client presence
- **Role model:** `support` = the developer company. Only support creates accounts, changes roles, manages the support plan and opens the support console. `owner`/`admin` = the client, who runs every store page and cannot create or change accounts. The rule is enforced in server actions, not only hidden in the UI.
- **Guards:** no self role change; the last owner and the last support account cannot be demoted.
- **Bootstrap:** the first support account is created on the server with `scripts/create-support-account.ts`.
- **Support plan:** moved to `/admin/support-plan`. Support records payments; the client sees it read-only, with a disclosure that support can see presence.
- **Presence:**
  - additive migration `20261122150000_admin_presence` adds `AdminUser.lastSeenAt/lastSeenPath/lastSeenIp/lastUserAgent/lastLoginAt` and the `AdminPresenceEvent` table;
  - `POST /api/admin/presence` heartbeat runs every 45 s, and every 20 s for support;
  - sign-in records a `login` event; coming back after 5 minutes idle records an `online` event;
  - support gets an in-app toast, plus a browser notification if permission is granted.
- **Console:** `/admin/support` shows presence, system health (env names only, never values), security, operations and catalog/search readiness.
- **Checks:**
  - `test:staff` 34/34; week3 63/63; wholesale-security OK; security-storage OK; tsc OK; lint OK;
  - d1-axe 108/108;
  - support-role axe on console, plan, team and channel: 16/16.
- **Open gap:** alerts only reach support while an admin tab is open. Push alerts with the browser closed need an external channel (Telegram bot, email or Web Push). Impact: medium. Effort: small for Telegram.

### 2026-11-23 — Production release 75243ed (owner: «ارفع كل التغييرات عالسيرفر»)
- Web only; worker unchanged (started 2026-11-15). Two additive migrations applied. Dump `rareoud-pre-release-20261123-115521.dump`, image `rare-oud-web:pre-release-20261123-115521`, source `src-pre-release-20261123-114514.tgz`.
- Copy: «حين يصبح الخشب صوتاً»; «صدر» → «وجه». GSAP pins replaced by sticky scenes: home CLS 5.97 → 0.007 (live, phone profile).
- **Finding:** production has `WHATSAPP_OUTBOUND_ENABLED=true` and a connected session, which contradicts CLAUDE.md. Not changed. Needs owner decision.
- **Finding:** live LCP on a 4x-throttled phone profile is 2.5–4.3 s warm (local build 0.4–1.2 s): network/server distance and TTFB ~0.87 s. Impact medium.
- Not tested: iPhone/Safari engine (WebKit not installed), real devices. GitHub repo is public; nothing pushed.

### 2026-11-23 (later) — Mobile scenes release 47acdd0 (owner: «نعم، انشر الآن»)
- Web only, worker unchanged, no new migrations. Dump `rareoud-pre-release-20261123-124915.dump`, image `rare-oud-web:pre-release-20261123-124915`, source `src-pre-47acdd0.tgz`.
- Phone logo is compositor-only; bowl centred at full sharpness and turns to the oud's face; rose starts uncarved; dark loading stage. Live check: no page errors, CLS 0.015.
- Open: slow first paint from outside (see live FCP measurement); not tested on real phones / Safari.

### 2026-11-23 — Release cafbec4 + Cloudflare preparation (owner: «الإعداد ونشر الإصلاح»)
- Rose and light drawn as one surface on phones; loader holds its place. Web only, worker unchanged, no migrations. Source backup `src-pre-cafbec4.tgz`.
- nginx (rareoud.com site only): real visitor address from Cloudflare networks; X-Forwarded-For is now a single trusted address (was client-spoofable). Script `deploy/apply-cloudflare-realip.sh`, backup `nginx-rareoud.com-20261123-144040.conf`.
- DNS on Cloudflare (aria/arvind), records still DNS-only. Pending: proxy on, privacy-policy mention.

### 2026-11-23 (night) — Release 1f591b0 (owner: fix list + «وبعدها انشر»)
- Language is now a route segment (`app/(storefront)/[lang]`, middleware rewrite, public URLs unchanged). Switch 31–120 ms on live; header, footer and <html> follow. Root causes: `/shipping` missing from the middleware matcher (also had no CSP); prefetches of the other language's link were writing `ro_locale`.
- Shipping: "Another country" was undone by restoring the remembered governorate. Calculator no longer asks for address/email it never used.
- New phone menu (strings) and phone filters. `NavPing` works around a lost wake-up in soft navigation (filters could hang; present before, masked by slow images).
- Terms and cookies: public PLACEHOLDER text replaced (needs the client's legal review); Cloudflare named in privacy. TENEGTA signature live.
- Checks: live flow all pass via Cloudflare; 48-page sweep clean; axe 108/108; week3 63, staff 34, deals 20, fulfilment 35, wholesale, storage, shipping rates. Backups: `src-pre-1f591b0.tgz`, dump and `rare-oud-web:pre-release-*`.
- Open: unknown product slug answers 200 (soft 404, pre-existing). Real devices and Safari untested.

### 2026-11-24 - Release 0a84773 (owner: speed, 404, signature, publish)
- Storefront has its own stylesheet (app/storefront.css trimmed by scripts/postcss-storefront.cjs): 656 KB to 245 KB, 95 to 40 KB gzipped. Pixel comparison of 58 page captures and 7 states: identical except the intended signature and 404 changes. First paint on live from here: 1.6-2.8 s (was 2.2-4.3 s).
- Real 404 for unknown products and offers (loading boundary removed; thin progress bar instead). New 404 pages.
- Signature: 'Site by' / Arabic equivalent, quiet lockup.
- Checks: week3 63, staff 34, deals 20, fulfilment 35, wholesale, storage, shipping; axe 108/108; live flow 21/21 via Cloudflare.
- Open: server disk 77% (Docker build cache 20.8 GB, 5 rollback images); the release script refuses at 82%. Owner permission needed to prune.

## 2026-11-24 — سطح المكتب: الشعار والخشب والأوتار
- شعار سطح المكتب ذرات كثيفة (بكسل مباشر، تخفيف ذاتي للأجهزة البطيئة)؛ الجوال كما هو. إعادة تركيب المشاهد عند عبور 900px (كان الشعار يختفي). الخشب 1k أولاً ثم الدقة العالية للمعروض فقط؛ تعافٍ من فقد WebGL وصور بديلة. الأوتار أوضح وتهتز صامتة. التوقيع: اسم TENEGTA فقط. سكربت النشر ينظف صور التراجع القديمة (يبقي اثنتين) وكاش البناء (6GB).
- **نُشر 2026-11-24:** d04c74e، العامل لم يُمس، التنظيف أزال أربع نسخ تراجع قديمة (القرص 56%).

## 2026-11-25 — المحادثات والمراحل والفواتير (نُشر 907f072، العامل لم يُمس)
- سبب التعليق: الرد كان يذهب لواتساب كلما كان متصلاً حتى لرقم لم يراسلنا قط. الآن اختيار قناة لكل رد + تبويب «محادثات المنصة» + نقل الرسالة العالقة للمنصة. رقم التاجر يُعتمد من الإدارة قبل أي ربط.
- محرر فواتير (مسودة/إصدار مجمّد/قفل بعد الدفع) للأقسام الأربعة؛ عمولة وساطة 2% (الفواتير الصادرة سابقاً لا تتغير). إلغاء واسترداد وتأكيد استلام. تأكيد الدفع للإدارة فقط.
- migration إضافية: 20261126100000_chat_refund_invoice. اختبار: npm run test:trader-ops.

## 2026-11-25 — صفحة المنتج (غير منشور)
- خطأ حذف الفيديو: صفحة مفتوحة قبل النشر. الآن تتعافى وحدها + تنبيه نسخة أحدث.
- مسرح القطعة (متجر + تاجر)، استوديو وسائط، ختم الشعار على الصور (الأصل محفوظ خارج العام)، حد رفع الأكشن 50MB.

## 2026-11-25 — Product anatomy in 3D and house watermark (local, not published)
- `lib/catalog/oud-geometry.ts` derives the oud from the entered measures; `components/oud3d/*` draws it (three.js), flat SVG without WebGL. The product form shows it live. Measures outside an oud's range are listed but not drawn.
- Watermark is now a corner lockup plus a faint tiled field and EXIF copyright (`lib/catalog/watermark.ts`). Images stamped earlier keep their old seal until re-stamped.
- New check: `npm run test:oud-geometry`.

## 2026-11-26 — Piece studio, anatomy teardown, trader emails (local, not published)
- **Cut-out engine:** `lib/catalog/cutout.ts` runs the ormbg segmentation model (Apache-2.0) on the server with `onnxruntime-node` (new dependency, MIT). Each uploaded picture has a "cut out onto the studio" toggle: the instrument on the house black with a plum glow; the photograph is kept in `storage/uploads/originals/` and can be put back. Works with the seal. Built-in (non-uploaded) pictures say why the button is off.
- **Anatomy:** the model no longer draws face ornament (roses, guard, heart) — not accurate per piece. Instead the product page opens with a scroll-driven teardown (`components/oud3d/oud-teardown.tsx`): the face lifts off and turns over to show its bars, the ribs fan out around the neck and tail blocks, the neck and pegbox come away; labels are pinned to the parts and carry the piece's own woods and measures. The hand-turned explorer follows it. A face-from-photo reader was tried and removed at the owner's request.
- **Product page:** the "play the strings" section is gone; only the piece's own recording plays.
- **Traders:** the sign-in email is made from the name (`lib/deals/trader-email.ts`): common Arabic names keep their usual spelling, others are transliterated; always `@rareoud.com`, never repeated (`name2@`, `name3@` …). No mail is sent to these addresses.
- **Deploy notes:** the Docker build fetches the model (`scripts/fetch-models.mjs`, pinned revision + SHA-256, 176 MB) and skips CUDA; the image grows by about 250 MB. One picture at a time, 2 threads (`RO_CUTOUT_THREADS`). Locally the compact 44 MB model was used (slow connection); the full model is untested.
- Checks: `npm run test:oud-geometry`, `npm run test:trader-email`.

## 2026-11-27 — Anatomy: the three roses, exact measures (local, not published)
- **Roses:** the face has its three openings cut through the board, each with a carved lattice set inside and an inlaid ring; the dark of the bowl shows through. The admin places them (centre from the joint, offset from the centre line, diameter) in a new "الشمسيات الثلاث" section of the oud specs (`oudSpecs.roses`, JSON, additive); empty = the usual place. Values that would put a rose off the face or over another are brought back to where it fits.
- **Exactness:** the bridge now sits at string length − neck length anywhere on the lower face (was clamped to 70–130 mm from the tail). `npm run test:oud-geometry` checks entered roses land exactly (28 checks).
- **Fixes:** the inner neck and tail blocks are sized to the bowl (a corner used to show through), and in the explorer's "take apart" view they go with the bowl instead of floating. The bowl shows pale lines between its ribs outside and is dark inside.
- **Teardown:** the face chapter labels the large rose and its diameter; the last chapter ends face on with tags for width, face length, neck and string length.

## 2026-11-27 — Picture cut-out removed (local, not published)
- At the owner's request the studio cut-out is gone: the button, `lib/catalog/cutout.ts`, `lib/catalog/studio.ts`, `scripts/fetch-models.mjs`, the `onnxruntime-node` dependency, and the model step in the Dockerfile (back to the live version). The seal (watermark) stays.
- Pictures already cut out on the live site (names ending `-st.webp` / `-st-wm.webp`) stay as they are and still work with the seal; an admin who wants the photograph back replaces the picture.
- The live preview in the admin also wakes on scroll and on a view change (it could stay blank after a fast scroll), and starts on the view its buttons show.
- Client deliverables (not in git): `deliverables/تشريح-القطعة-عرض.mp4` (3:10) and `deliverables/تقرير-ميزة-تشريح-القطعة.pdf` (6 pages).

## 2026-11-27 — Launch polish (published)
- **Product page:** the photographs and the anatomy now live in one app-like showcase at the top (tabs, swipe, arrows, thumbnails, tap to zoom, full screen; anatomy in steps by chips or arrows, drag to turn). Nothing waits on the page's scroll; the 3D loads only when its tab is opened. The long scroll sections (views, teardown, explorer) are gone; a plain specification list follows the story.
- **Sign-in (admin and trader):** one dark brand screen with a glass panel; security behaviour unchanged.
- **No draft wording:** placeholder legal fallbacks, "being prepared" texts and environment wording removed from what customers and staff can read.
- **Data:** the test product `shipping-calc-demo-oud` ("عود تجريبي — حاسبة الشحن") was moved back to draft on production (not deleted).
- **Follow-up (a15bd67, published 2026-11-27 18:45 UTC):** bridge stands three neck lengths from the nut; the password eye and the select arrows follow the field's own direction (a left-to-right currency select on an Arabic page no longer hides its text). Checks: tsc, lint, week3 63/63, wholesale-security, security-storage, oud-geometry 28/28, staff 34, trader-ops 37, d1-axe 36 scans 0 failed. Live: health shows `a15bd67`, the test product returns 404 and is absent from the catalog, WhatsApp worker untouched.

## 2026-11-27 — Live model beside the admin measures; phone anatomy redesign (published d00bceb)
- **Admin product form:** the 3D model sits beside the measures and roses (pinned above them on a phone), reshapes on the next frame inside the running scene (no rebuild, no flash), keeps a steady camera against a dashed common oud so a size change reads as one, and turns to the field being typed (a measure lights its line, the roses turn the face).
- **Product page, phone:** the stage fits between the header and the order bar; the anatomy's text is a card under the oud (no overlap, part labels hidden on phones), stepped by arrows, dots or a swipe. The order bar shows whenever the main button is out of sight. Desktop unchanged.
- Checks: tsc, lint, week3 63/63, wholesale-security, security-storage, oud-geometry 28/28, staff 34, trader-ops 37, d1-axe 36 scans 0 failed. Live: health `d00bceb`, Farabi anatomy walked on a phone (390×664), WhatsApp worker untouched.
- **Open (content, not code):** Farabi's story text reads "Null" and its measures (face width 68 mm, length 66 mm) look like placeholders; to be corrected in the admin.

## 2026-11-28 — Placeholder descriptions hidden (published 0fc6ce3)
- Cause of "Null" on Farabi: the Arabic description "فارغ" was filtered as a stand-in, then the English "Null" was shown in its place. "null/undefined/nil/nan" are now stand-ins too; the filter (`lib/catalog/meaningful.ts`, browser-safe) also guards the page metadata, JSON-LD, featured card and quick view. The story section hides when nothing real is left.
- Live: health `0fc6ce3`; Farabi AR/EN show no "Null", meta description falls back to the house sentence; WhatsApp worker untouched.
- Still open before launch (owner): Farabi's real measures and description; legal texts reviewed; a pass on a real iPhone/Android; code only on this PC and the server (no private remote); backups only on the server.

## 2026-11-28 — Dashboard, carousel, shipping board, team channel, support plan and console (published 01673d5)
- **Dashboard:** KPI cards open their filtered lists; footer = this week vs last week (the brokerage card had a hard-coded 0); sparkline days on hover. Requests chart stacked by kind with legend toggles and a clickable day list. Needs-action newest first (queries were unordered with take 40). Activity: new requests/deals/wholesale/traders and brokerage events, hidden records filtered, runs on one record folded, every line a link. Export now downloads a CSV (the button did nothing).
- **Promo carousel:** PromoBand extended (migration `20261128100000_promo_carousel`, additive). Bands existed but were never shown. Store home + trader home; occasion looks (Christmas, Ramadan, Eid, New Year, Black Friday, winter, launch), countdown, pause button, swipe/keys, still under reduced motion. Managed under Offers → Promo carousel with true-scale live preview and picture upload; `/admin/promos` redirects there. Note: occasion colours (green/red/gold…) go beyond the ink/sand/plum identity by the owner's request; they live only in `styles/promo-carousel.css`.
- **Shipping:** `/admin/shipping` is a destinations board: one currency per destination (e.g. UAE in AED), methods on/off, per parcel or first kilo + each kilo, live customer price; imported weight tables kept untouched; a currency change warns that amounts are not converted; a typed price approves, an untouched unapproved rate stays hidden unless ticked. Advanced pages behind "Advanced options".
- **Team channel:** chat layout (day groups, own messages aside), open-issues panel with resolve, team presence, order references link to records, 10 s refresh.
- **Support plan:** hero with paid ring, fee, next due and live proof of what is covered.
- **Support console:** overall status + live checks (30 s), error log (`AppErrorLog`, migration `20261128120000_app_error_log`, additive; server via `instrumentation.ts` onRequestError, browser via `/api/client-error`; scrubbed, grouped, reopen on recurrence), storage (disk, DB and largest tables, uploads by folder), quick fixes (refresh cache, unlock sign-in, sign out everywhere; support role, audited), copy diagnostics. `docker-compose.prod.yml`: backups mounted read-only into web so the console sees the last daily backup.
- Checks: tsc, lint; week3 63, wholesale-security, security-storage, oud-geometry 28/28, staff 34, trader-ops 37, admin-dashboard-kpi 10, shipping-engine 3900, shipping-db 556, deals-flow 20, stock 11, retail-order-page 19, f5-security 6; d1-axe 36 scans 0 failed; axe on the 7 new admin pages 0 (after the chart role fix).
- Published 2026-11-28 07:45 UTC: health `01673d5`, both migrations applied after the release dump, WhatsApp worker untouched. Server: `/var/lib/rareoud/backups` given to the web container's group (gid 1001, mode 750, the folder only) so the console can list the daily backups; to undo: `chgrp root` + `chmod 700`. No slide is live yet, so the carousel stays hidden until one is published.


## 2026-12-12 — Trader portal guided tours (PR #67, published 4dea6d7)
- First-visit guided tour per trader page (home, deals, new deal, deal detail, wholesale, wholesale requests and detail, offers, quality inspection and detail, profile, messages, notifications, shipments); help button in the header replays it. Spotlight + arrowed card, AR/EN, RTL, mobile docking, keyboard/Esc/focus trap, reduced motion. Details: `docs/trader-tour/README.md`.
- Migration `20261212120000_trader_onboarding_tours` (additive: `TraderAccount.onboardingTours JSONB NOT NULL DEFAULT '{}'`); localStorage fallback.
- Found in passing, fixed in PR #68 (published with the tours): the «?» help button now has an English accessible name; the quality-inspection request form, detail page, payment/approval/photo cards, photo picker and the deal phase card follow the trader's language; `/trader/shipments` now lists shipped deals (deal shipping lives on the deal, not in `Shipment`), with ownership checks added to `test:shipping-shipments`.
- Published 2026-12-12 06:33 UTC via `deploy/release-from-main.sh`: health `4dea6d7`; pre-release dump `rareoud-pre-release-20261212-063339.dump`, rollback image `rare-oud-web:pre-release-20261212-063339`; migration `20261212120000_trader_onboarding_tours` applied (dry-run first on a scratch DB restored from the 2026-12-11 dump, then dropped); `/`, `/catalog`, `/returns`, `/trader/login`, `/en` = 200; WhatsApp worker not restarted, WhatsApp env untouched; no web errors in logs.
- Checks before release (combined tree): tsc, lint; week3 63, wholesale-security, security-storage, shipping-shipments 39, deals-flow 20; d1-axe 136 scans 0 failed (on next start); axe on the open tour card 0 (16 cases); client bundles free of Prisma/server-only.

## 2026-12-12 — Admin shipping screens (PR #70)
- Review of `/admin/shipping/*`: all 9 pages load without errors or mobile overflow; the destinations board, server-side status machine, audit log, admin-only access and minimal-PII tracking page are sound; shipping-db 556, shipping-engine 3908, shipping-rates, shipping-shipments pass.
- Fixed (items 1–3 of the review): the create form now picks the request from a searchable list and prefills recipient, phone, destination, method, price and currency from the order (currency was always USD); recipient and destination are required server-side; one active shipment per order (a cancelled one can be replaced) and shipped orders leave the list; the list shows order reference with link and kind (retail rows showed «—»), customer/trader, date, recipient, destination, price, history, counts per status and search; open shipments can be corrected (logged on the shipment); errors read as sentences; retail rows point to the order page so the customer is told on WhatsApp. `test:shipping-shipments` 54.
- Fixed after (items 4–6): wholesale and inspection requests now stay in step with their shipment both ways (carrier, tracking, shipped; a delivered shipment closes an inspection request as delivered, logged on both) — `lib/shipping/parent-sync.ts`; deals keep shipping only on the deal (no Shipment rows), so there is nothing to disagree. Commercial invoice lists every order type with unit price, line total, goods total, shipping and grand total. Destinations board: shorter list on phones, save bar above the tab bar, prices as «60 USD». Rates table: readable basis labels, 50 per page. Simulator: destination labelled (axe 0), fields aligned. `test:shipping-shipments` 61.
- Known, unrelated: `test:f5-action-contracts` fails 3 product-validation checks on main as well (stale since 2026-10-28; its inventory file is outdated).
