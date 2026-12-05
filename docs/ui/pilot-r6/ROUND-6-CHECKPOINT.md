# Round 6 — first checkpoint (carry-over + AD-07/08)

Branch: `ui/pilot-world-class` · local only · no push/deploy · WhatsApp flags unchanged (`false`).

Owner Round 5 / 5.1 **APPROVED WITH CARRY** → carry items fixed first, then Round 6 products + categories. **Stop for written review.**

## Carry-over (1–9)

| # | Item | Result | Evidence |
|---|---|---|---|
| 1 | Modal portal + full-viewport scrim + focus/Esc | **PASS** | `modal-scrim-gate.json` — scrim 1440×900, `parentIsBody`, sidebar/topbar covered, `aria-modal` |
| 2 | Brokerage stepper / contrast → 0 | **PASS** | `lavender-contrast-gate.json` — lavender **0**, contrast **0** on all sampled routes (lists + details, dark+light, 1440+390). Lifecycle rail + DetailStepper use rad tokens; active phase pill `--rad-acf` / white |
| 3 | nowrap on date/time cells + KV values | **PASS** | `.rad-kv dd` + `.rad-nowrap` + list created cells; admin formatters use 24h (no orphan «ص») |
| 4 | Dark 1440 proof shots (lavender positions) | **PASS** | `r6-brokerage-kanban-dark-1440-ar.png`, `r6-brokerage-detail-dark-1440-ar.png`, `r6-customer-detail-edit-dark-1440-ar.png`, `r6-deal-negotiation-dark-1440-ar.png`, `r6-wholesale-ops-dark-1440-ar.png` |
| 5 | One Latin admin formatter module | **PASS** | `lib/i18n/admin-format.ts` — `formatAdminNumber/Date/Time/ListCreated/Money`; fixtures + live lists/details + products use it (`nu-latn`, `tabular-nums`, `5,848 US$`) |
| 6 | Single status colour map | **PASS** | `adminPillToneForStatus` + `statusToneToPill` (incl. `neutral`→`no`); list + detail share map; `.rad-p-ok/.rad-p-no/.rad-p-err` defined |
| 7 | Brokerage «الخطوة التالية» | **PASS** | `line-clamp-2` + `title={next}` + `overflowWrap: anywhere` |
| 8 | Masked phone LTR DOM gate | **PASS** | `phone-dir-gate.json` — text `+963 9•• ••• 003`, `direction:ltr`, `unicode-bidi:isolate` |
| 9 | Mobile steppers scroll + edge fade + no dead header | **PASS** | `.rad-stp-scroll` mask fade; `scrollIntoView({inline:'center'})` on current step; `.rad-dh-noact` when no actions |

### Contrast gate JSON (target 0)

`lavender-contrast-gate.json` → **pass: true**, totals `{ lavender: 0, contrast: 0 }`.

Fixed roots for the last two fails: dark-theme ink bridge (`--ro-ink-7xx` were mapped to surfaces) + brokerage admin alert cards on rad tokens + opaque mobile tab bar.

## Matching (`/dev/ui-kit/requests` vs HTML baseline with omitted chrome hidden)

Baseline generated from `docs/ui/ui-kit/admin-requests-list.html` with checkbox / source / bulk / export·new hidden via injected CSS; compared to live `/dev/ui-kit/requests`. Theme via PortalThemeProvider (localStorage + topbar toggle).

| Theme | Full ≤2% | Sidebar ≤3% | Topbar ≤3% | Page-head ≤3% | List-card ≤3% | Geometry ±2px |
|---|---|---|---|---|---|---|
| dark | **5.41%** | 1.77% ✓ | 2.43% ✓ | **2.91%** ✓ | **7.80%** | 60 / 268 / 32 / 62 ✓ |
| light | **6.08%** | 1.94% ✓ | 2.32% ✓ | **2.59%** ✓ | **8.45%** | same ✓ |

Page-head cleared the 3% gate after fair baseline. List-card still over (status taxonomy / filter chips / money labels differ from static HTML by design — live uses real status keys + `US$` formatter). Shell geometry remains green. Artifacts: `matching/REQUESTS-MATCHING.json` + diffs.

## Round 6 — AD-07 products + AD-08 categories

- Products list: rad DataTable + gallery toggle, `formatAdminMoney`, status pills via shared map.
- Product editor `/admin/products/[id]` + `/new`: DetailHeader + Card + existing `ProductForm` / server actions unchanged.
- Categories: rad page head + `CategoriesManager` (shared Modal portal).

### Shots (`docs/ui/pilot-r6/`)

- `r6-products-list-{dark|light}-1440-ar.png`, `r6-products-list-dark-390-ar.png`
- `r6-product-editor-{dark|light}-1440-ar.png`, `r6-product-new-dark-1440-ar.png`
- `r6-categories-{dark|light}-1440-ar.png`
- Carry proof shots listed above

## Constraints

- No WhatsApp connect/outbound, no `.env` commits, no worker, no push, no new server actions / schema.
- `npx tsc --noEmit` clean.
- Proposed later (not done): traders drawers polish, offers, login/2FA skins, settings/security, 404/500/forbidden — next Round 6 segments after this checkpoint.

**Awaiting owner written approval to continue Round 6.**
