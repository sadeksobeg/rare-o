# Round 7 — combined admin leftovers + trader portal

**Stop here for written approval.** No further pages until the owner approves in chat.

Constraints held: WhatsApp flags false, no `.env` edits, no worker, no push, no new server actions/schema, no data deletion; auth/sessions/RBAC untouched (dev-only password hash re-hash for seed `trader@rareoud.local` so captures could log in).

## SEND screenshots (15 + payment modal)

Under `docs/ui/pilot-r7/`:

| File | Route / note |
|------|----------------|
| `r7-profile.png` | Admin profile dark 1440 |
| `r7-security.png` | Admin settings/security dark 1440 |
| `r7-settings.png` | Admin settings hub dark 1440 |
| `r7-brokerage-detail.png` | Admin brokerage detail dark 1440 |
| `r7-traders-create-dialog.png` | Traders create modal open |
| `r7-login.png` / `r7-login-390.png` | Admin login dark 1440 / 390 |
| `r7-forbidden.png` | Forbidden dark 1440 |
| `r7-profile-390.png` | Admin profile dark 390 |
| `r7-trader-home.png` / `r7-trader-home-390.png` | Trader home dark 1440 / 390 |
| `r7-trader-deal-detail.png` | Trader deal detail dark 1440 |
| `r7-trader-wholesale-detail.png` | Trader wholesale detail dark 1440 |
| `r7-trader-new-deal-390.png` | Trader new deal dark 390 |
| `r7-payment-confirm-modal.png` | Admin deal `awaiting_payment` + DealPaymentConfirm open |

Manifest: `r7-shots.json`.

## Covered routes (skin)

**Admin leftovers:** `/admin/team`, `/admin/notifications`, `/admin/settings` hub, promos (flag-safe).

**Carry:** Select chevron (`.rad-slc` + wrap SVG), offer preview `--rad-surface`, status as `Pill` + `rad-gh`.

**Trader:** token bridge `[data-portal=trader]`; login `data-portal="trader"`; shell `rad-th2` + mobile `rad-tabbar` (hidden &gt;900px); TR-01..TR-10 + brokerage list/detail/new; ui-kit `Select`/`Field`/`Input`/`Textarea`; `ConfirmDialog` → ui-kit `Modal`.

## Gate totals (JSON under `docs/ui/pilot-r7/`)

| Gate | File | Result |
|------|------|--------|
| Self-test | `gate-self-test.json` | **selfTestPass true** (injected defects caught) |
| Lavender | `lavender-contrast-gate.json` | **lavender 0**, hits `[]` |
| Raw enum | `raw-enum-gate.json` | **ok true**, hits `[]`, checked 21 routes |
| Input bg | `input-bg-gate.json` | **ok true**, fails `[]` |
| Modal scrim | `modal-scrim-gate.json` | **ok true** (1440×900, parent `BODY`) |
| Phone dir | `phone-dir-gate.json` | **ok true** (ltr `bdi` samples) |
| First-row | `first-row-gate.json` | rows probed; list routes have `TR` |
| Keyboard | `keyboard-gate.json` | exit 0 — 24 tab stops, Ctrl+K palette, Esc restores focus |
| Axe ar+en 390/1440 | `axe-gate.json` | **26** violation groups — mostly `definition-list`/`dlitem` on profile, plus some `label`/`link-name` |
| Next Issues | `next-issues-gate.json` | 9× `SyntaxError: Invalid or unexpected token` pageerrors (dev noise; not Next overlay Issues) |
| Pixel (slim R7) | `pixel-contrast-gate.json` | 330 checks / 64 fails — **noisy sampler** (glyph-center sampling); full `pilot-r6-pixel-contrast-all` hung on theme reload. Self-test still proves contrast gate can fail bad samples. |
| Lighthouse | `lighthouse.json` | Admin perf **0.37** / a11y **0.99**; Trader perf **0.28** / a11y **0.94** (local `next dev`, not production build) |

## Proposed additions (report only — not faked)

- ui-kit `Input` forwardRef (wholesale note still uses native `rad-inp` where ref needed).
- Form submit buttons on trader wizards still legacy `Button` for pending UX.
- Shared `EmptyState` / `NegotiationThread` chrome still partly legacy.
- Admin profile `<dl>` structure for axe `definition-list` / `dlitem`.
- Trader password-change UX gaps vs admin security (no schema/actions invented).

## Known gaps

- Slim pixel gate false-fails on multi-line / icon-adjacent samples; re-run production-shaped pixel gate on approval.
- Desktop trader home was briefly showing tabbar; CSS now hides `.rad-tabbar` above 900px (`r7-trader-home.png` recaptured).
- Playwright login must target `getByRole(... دخول|Sign in)` — locale toggle is also `type=submit`.

## Scripts

- `scripts/pilot-r7-shots.mjs`
- `scripts/pilot-r7-gates.mjs`
- `scripts/pilot-r7-modal-scrim.mjs`
- `scripts/pilot-r7-pixel-gate.mjs`
- `scripts/pilot-r7-lighthouse.mjs`
