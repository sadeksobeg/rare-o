# Round 6 — Checkpoint 2 carry-over + Checkpoint 3

Branch: `ui/pilot-world-class` · local only · no push/deploy · WhatsApp flags unchanged (`false`).

**Owner decision (CP2):** approved with carry-over. Fixes below first, then CP3 in the same run, then one stop.

## Gate integrity (false-pass fix)

Previous “542 checks / 0 fails” missed unreadable dark primary labels (plum→cream). Extended coverage:

| Gate | Artifact | Result |
|------|----------|--------|
| Pixel contrast (labels + **buttons over gradients** + **icons ≥3:1** + chips + placeholders + nego lines + open create modal on traders) | `pixel-contrast-gate.json` | **PASS** — 1072 checks, 0 fails |
| Lavender (solid + **background-image** / gradients; avatars excluded) | `lavender-contrast-gate.json` | **PASS** — lavender 0, contrast 0 |
| SELF-TEST on `/dev/gate-self-test` (dark-on-dark, gradient button, lavender tile, icon, nego terms) | `gate-self-test.json` | **PASS** — gate correctly **fails** all 5 injected defects |

Per-route `byType` counts (label / button / icon / chip / placeholder / nego) and `minRatio` are in `pixel-contrast-gate.json`.

## Carry-over fixes

1. Dark primary → solid `--rad-btn` / `--rad-btn-tx` (cream + dark text); legacy gradient killed for admin/trader.
2. Traders create / disable / reset → shared `Modal` + ui-kit; soft danger (no solid pink); temp-password `/dev/ui-kit/traders` fixture.
3. Traders mobile: email, counts, actions.
4. Products mobile: stacked rows, no horizontal clip at 390.
5. Add-trader icon inline; row actions → ui-kit small secondary.
6. Product editor: opaque sticky save at bottom (z below topbar); preview height=content + image + `formatAdminMoney`; spec icons `--rad-tx2`.
7. Negotiation terms → `--rad-tx2`; message bubbles → `--rad-surface3`.
8. Brokerage: translated timeline statuses; `formatAdminDate`; Arabic age on kanban; shared `brokeragePillTone`; terminal banner says status once.
9. Preview tiles → neutral `--rad-surface3` (no lavender gradient).
10–13. Offer/product Select → ui-kit; UI font on chrome titles; offer bottom status → `Pill`; decorative font only in preview content.

## Checkpoint 3 (skin only)

- Login form panel → rad dark auth (ui-kit aligned); logic/sessions/RBAC untouched.
- `/dev/auth-states` fixtures: error / lock / 2FA / recovery.
- `/admin/profile` + `/admin/settings/security` token surfaces.
- Forbidden + RouteError / 404 chrome.

## Evidence shots (`docs/ui/pilot-r6/`)

**Carry:** traders list (dark/light 1440+390) + create/disable/reset/temp-password dialogs; products list 390; product editor + new (full page); offers new + detail; deal negotiation; brokerage kanban + detail.

**CP3:** login 1440+390; auth-error/lock/2fa/recovery; profile + security (dark/light 1440+390); forbidden; 404.

Manifests: `r6-cp2-carry-cp3-evidence.json`, `r6-cp2-carry-cp3-remainder.json`.

## Constraints

- No WhatsApp connect/outbound, no `.env` commit, no worker, no push, no new server actions/schema, no data deletion.
- Test-data note: offers still hold many `reg-gate-…` / `reg-draft-…` rows and products with `10 TEST` prices — cleanup remains for a later owner-approved pass (no deletion this run).

**Stop for owner visual review.**
