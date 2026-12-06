# Round 6 — checkpoint 2 (visual evidence + token bridge)

Branch: `ui/pilot-world-class` · local only · no push/deploy · WhatsApp flags unchanged (`false`).

Owner rejected text-only CP2 — judgment requires screenshots. This package is the shot list + gate artifacts. **No Checkpoint 3 until owner confirms these images.**

## Owner-requested shots (all under `docs/ui/pilot-r6/`)

### 1. Traders
| File | Notes |
|------|--------|
| `r6-traders-list-dark-1440-ar.png` | List with fixture rows (`RO_SHOW_UI_FIXTURES=1` for capture only) |
| `r6-traders-list-light-1440-ar.png` | |
| `r6-traders-list-dark-390-ar.png` | |
| `r6-traders-create-open-dark-1440-ar.png` | Create dialog open |
| `r6-traders-disable-open-dark-1440-ar.png` | Disable confirm open (not submitted) |
| `r6-traders-reset-open-dark-1440-ar.png` | Reset-password confirm open (not submitted) |

### 2. Offers
| File |
|------|
| `r6-offers-list-dark-1440-ar.png` |
| `r6-offers-list-light-1440-ar.png` |
| `r6-offers-new-dark-1440-ar.png` |
| `r6-offers-new-light-1440-ar.png` |
| `r6-offers-detail-dark-1440-ar.png` |
| `r6-offers-detail-light-1440-ar.png` |
| `r6-offers-new-dark-390-ar.png` |
| `r6-offers-detail-dark-390-ar.png` |

### 3. Product editor (recapture)
| File |
|------|
| `r6-product-editor-dark-1440-ar.png` |
| `r6-product-editor-light-1440-ar.png` |
| `r6-product-editor-media-dark-1440-ar.png` |
| `r6-product-editor-media-light-1440-ar.png` |
| `r6-product-editor-dark-390-ar.png` |
| `r6-product-editor-light-390-ar.png` |
| `r6-product-new-dark-1440-ar.png` |
| `r6-product-new-light-1440-ar.png` |

### 4. Products list + categories
| File |
|------|
| `r6-products-list-dark-1440-ar.png` |
| `r6-products-list-light-1440-ar.png` |
| `r6-products-list-dark-390-ar.png` |
| `r6-products-list-light-390-ar.png` |
| `r6-categories-dark-1440-ar.png` |
| `r6-categories-light-1440-ar.png` |

### 5. Brokerage + negotiation
| File |
|------|
| `r6-brokerage-kanban-dark-1440-ar.png` |
| `r6-brokerage-detail-dark-1440-ar.png` |
| `r6-deal-negotiation-dark-1440-ar.png` |

Manifest: `r6-cp2-visual-evidence.json` (+ `r6-cp2-traders-dialogs.json` for dialogs with fixtures visible).

## Token-level legacy bridge (not per-component)

- Inventory: `legacy-utility-count.json` — **161 hits / 42 files** still *reference* `text-ro-ink` / `bg-ro-paper` / related utilities under admin paths (classes remain; colors follow rad via bridge).
- Fix: `styles/tokens.css` remaps under `.ro-portal[data-portal="admin"]` (and dark/light) `--ro-ink-*`, `--ro-sand-*`, `--color-ro-*`, `--ro-text*`, `--ro-bg*`, **`--ro-plum-*` / `--color-ro-plum` / `--ro-link`** → `--rad-*`.
- Generic `.ro-portal[data-theme="light"]` now **excludes** admin (`:not([data-portal="admin"])`) so cream/ink hexes cannot undo the bridge.
- Primary portal buttons (`.ro-portal [data-ro-variant="primary"]` in `globals.css`) use `--rad-btn` / `--rad-btn-tx` — sand was dual-used as surface + button label; after sand→surface remap, `!important` plum gradients left dark-on-dark labels.
- Body-portaled `Modal` mirrors `data-portal` + `data-theme` + `.ro-portal` so `--rad-*` resolve outside the shell tree.
- Native `Dialog` title/body/panel use `--rad-tx` / `--rad-surface2` fallbacks.

## Pixel contrast gate (all in-scope admin routes)

- Script: `scripts/pilot-r6-pixel-contrast-all.mjs`
- Output: **`pixel-contrast-gate.json`** (full route / selector / ratio / min)
- Scope: ar, dark+light, 1440+390 — labels, secondary, placeholders, disabled, chips.
- Target: ≥4.5:1 (3:1 large/bold/disabled-with-label).
- **PASS** — `542` checks, `0` fails (generated `2026-11-09T20:46:30.985Z`).

### Per-route minimum

| Route | minRatio | fails |
|-------|----------|-------|
| /admin/requests | 6.56 | 0 |
| /admin/deals | 6.51 | 0 |
| /admin/wholesale | 6.51 | 0 |
| /admin/brokerage | 6.35 | 0 |
| /admin/customers | 6.56 | 0 |
| /admin/products | 5.87 | 0 |
| /admin/categories | 6.51 | 0 |
| /admin/traders | 6.51 | 0 |
| /admin/offers | 5.87 | 0 |
| /admin/products/new | 5.87 | 0 |
| /admin/offers/new | 14.7 | 0 |
| /admin/products/[id] | 5.48 | 0 |
| /admin/offers/[id] | 5.56 | 0 |
| /admin/brokerage/[id] | 5.47 | 0 |
| /admin/deals/[id] | 5.43 | 0 |
| /admin/wholesale/[id] | 5.43 | 0 |
| /admin/customers/[id] | 7.00 | 0 |
| /admin/requests/[id] | 6.10 | 0 |

## Lavender gate (incl. placeholders + open drawers/modals)

- Script: `scripts/pilot-r51-lavender-contrast-gate.mjs` → `lavender-contrast-gate.json`
- Routes: requests/deals/wholesale/brokerage/customers/products/categories/traders/offers + details; open create modals; `.rad-pt-empty` tiles.
- **PASS** — lavender `0`, contrast `0`.

## Constraints / stop

- No WhatsApp connect/outbound, no `.env` commit, no worker, no push, no new server actions/schema.
- Promos remain flag-gated.
- **Do not start Checkpoint 3** until owner confirms the screenshots above.

**Awaiting owner visual review of the PNGs.**
