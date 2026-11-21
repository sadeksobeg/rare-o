# Round 6.1 — fix pass (NOT Round 7)

**Stop here for written approval.** Trader portal (R7) does not start.

Constraints held: WhatsApp flags false, no `.env` edits, no worker, no push, no new server actions/schema (dev-only `noopLoginAction` + `force-500` fixture only), no data deletion; auth logic/sessions/RBAC untouched.

## Evidence map (filename per fixed item)

| # | Fix | Evidence |
|---|-----|----------|
| 1 | Themed skeletons (`--rad-surface2/3`); captures wait until no `[aria-busy]` / `.rad-sk` / `.ro-skeleton` | `r6.1-evidence.json` → `skeletonOnlyRoutes: []`. Settings finished loading: `r61-settings-dark-1440-ar.png`, `r61-settings-light-1440-ar.png` (not skeleton-only). |
| 2 | Profile: settings sgrid + SegControl + appearance داكن\|فاتح + UI font + no avatar DB sentence + neutral icon wells | `r61-profile-dark-1440-ar.png`, `r61-profile-light-1440-ar.png`, `r61-profile-dark-390-ar.png`, `r61-profile-light-390-ar.png` |
| 3 | Security: UI font, real lead, breadcrumb, no card-in-card, «كلمة المرور الحالية», 2FA Pill غير مفعّل/مفعّل | `r61-security-dark-1440-ar.png`, `r61-security-light-1440-ar.png`, `r61-security-dark-390-ar.png`, `r61-security-light-390-ar.png` |
| 4 | Offer form one radius + Select chevron (ui-kit Input/Select) | `r61-offers-new-dark-1440-ar.png`, `r61-offers-detail-dark-1440-ar.png` |
| 5 | Brokerage timeline tokens translated; table age Arabic (`11 يوماً` not `11d`) | `r61-brokerage-detail-dark-1440-ar.png`, `r61-brokerage-detail-light-1440-ar.png`, `r61-brokerage-table-dark-1440-ar.png`, `r61-brokerage-table-light-1440-ar.png` |
| 6 | Forbidden / 404 / 500 full-viewport themed | `r61-forbidden-dark-1440-ar.png`, `r61-404-dark-1440-ar.png`, `r61-500-dark-1440-ar.png` |
| 7 | Real login route (rounded fields, cream mark on dark chip, compact art ≤120px @390) | `r61-login-dark-1440-ar.png`, `r61-login-dark-390-ar.png` |
| 8 | `/dev/auth-states` = real `LoginForm` split + forced states; single totp field | `r61-auth-error-dark-1440-ar.png`, `r61-auth-lock-dark-1440-ar.png`, `r61-auth-2fa-dark-1440-ar.png`, `r61-auth-recovery-dark-1440-ar.png` |
| 9 | Full-page captures size viewport to document height (no 900px sidebar cut / stitch) | All `r61-*-1440-*.png` via `pilot-r61-evidence.mjs` |

### SEND list also captured
- Traders: `r61-traders-list-{dark,light}-{1440,390}-ar.png`, `r61-traders-create-open-dark-1440-ar.png`, `r61-traders-disable-open-dark-1440-ar.png`, `r61-traders-reset-open-dark-1440-ar.png`, `r61-traders-temp-password-dark-1440-ar.png`
- Products 390: `r61-products-list-{dark,light}-390-ar.png`
- Product editor + new (save visible): `r61-product-editor-{dark,light}-1440-ar.png`, `r61-product-new-{dark,light}-1440-ar.png`

## Gates (no bare PASS — cite JSON)

| Gate | File | Result |
|------|------|--------|
| Self-test (must catch 5 injected defects) | `gate-self-test.json` | **selfTestPass true**, missed `[]` |
| Pixel contrast (per-route `byType`) | `pixel-contrast-gate.json` | **1068 checks, 0 fails** |
| Lavender (incl. skeleton selectors) | `lavender-contrast-gate.json` | **lavender 0, contrast 0** |
| Raw enum scan | `raw-enum-gate.json` | **ok true, hits []** |

## Settings skeleton diagnosis
Earlier skeleton-only `/admin/settings` shots were **capture-before-settle**, not a stuck page. After waiting for skeletons to clear, settings renders fully (`skeletonOnlyRoutes: []` in `r6.1-evidence.json`).

## Scripts
- `scripts/pilot-r61-evidence.mjs`
- `scripts/pilot-r61-brokerage-recapture.mjs`
- `scripts/pilot-r6-raw-enum-gate.mjs`
- Lavender candidates extended for `.rad-sk` / `.ro-skeleton`
