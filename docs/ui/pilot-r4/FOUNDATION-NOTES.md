# Round 4 — UI kit foundation notes

Branch: `ui/pilot-world-class` · Visual/UI only · No commit/push/deploy.

## Created files

### CSS
- `styles/ui-kit.css` — shared list/detail kit styles
- Imported from `app/globals.css` (after `admin-dashboard.css` / `admin-inbox.css`)

### React (`components/ui-kit/`)
| File | Export |
|------|--------|
| `pill.tsx` | `Pill` |
| `avatar.tsx` | `Avatar` |
| `seg-control.tsx` | `SegControl` |
| `data-table.tsx` | `DataTable` |
| `filter-bar.tsx` | `FilterBar` |
| `bulk-bar.tsx` | `BulkBar` |
| `pagination.tsx` | `Pagination` |
| `skeleton.tsx` | `Skeleton` |
| `empty-state.tsx` | `EmptyState`, `NoResults` |
| `card.tsx` | `Card`, `CardHeader` |
| `index.ts` | barrel |

Existing `components/ui/*` (skeleton, empty-state, pagination, card, …) were **not** deleted — other pages still use them. Kit components are rad-styled siblings.

## Reference selectors ported (`admin-requests-list.html`)

| Reference | Ported as |
|-----------|-----------|
| `.pill` / `.p-new|.p-warn|.p-info|.p-ok|.p-no|.p-err` | `.rad-pill` + `.rad-p-*` (base in `admin-dashboard.css`; `p-no`/`p-err` in ui-kit) |
| `.avt` / `.g2`–`.g5` | `.rad-uk-avt` + `.rad-g2`–`.rad-g5` |
| `.seg` / `.ind` + `placeInd()` | `.rad-seg` / `.rad-ind` (CSS in dashboard; React `SegControl` implements placeInd) |
| `.tbar` / `.sin` / `.fch` / `.tsp` | `.rad-tbar` / `.rad-sin` / `.rad-fch` / `.rad-tsp` |
| `.dt` + sticky `th` + `--i*30ms` | `.rad-dt` |
| `.ck` | `.rad-ck` |
| `.who` / `.num2` / `.dim` / `.rowact` / `.src` / `.mono` / `.pt` | `.rad-who` / `.rad-num2` / `.rad-dim` / `.rad-rowact` / `.rad-src` / `.rad-mono` / `.rad-pt` |
| `.bulkw` / `.bulk` | `.rad-bulkw` / `.rad-bulk` |
| `.pgn` / `.pp` | `.rad-pgn` / `.rad-pp` |
| `.sk` / `@keyframes shim` | `.rad-sk` / `rad-shim` |
| `.nores` / `.rg2` / `@keyframes breathe` | `.rad-nores` / `.rad-rg2` / `rad-breathe` |
| `.ept` / `.rg` (large empty) | `.rad-ept` / `.rad-rg` |
| `.card` / `.ch` / `.cpad` | `.rad-card` / `.rad-ch` (dashboard) + `.rad-cpad` |
| `.kv` | `.rad-kv` |
| `.menu` / `.mo` / `.mb` / `.btn.dng` | `.rad-menu` / `.rad-mo` / `.rad-mb` / `.rad-btn.rad-dng` |
| ≤900px card transform (`.dt thead` hide, grid slots `.cid/.cwho/.cst`) | same under `.rad-dt` |

Shell chrome (sidebar, topbar, page head, KPI) stays in `admin-dashboard.css` — not re-extracted.

## SegControl RTL note

`placeInd` anchors the indicator with physical `left: 0` + `translateX(offsetLeft)` (and clears `inset-inline-start`), matching the HTML kit and the fix already documented on `.rad-seg .rad-ind` in `admin-dashboard.css`.

## AD-04 requests list (wired)

- `app/admin/(protected)/requests/page.tsx` + `loading.tsx`
- `components/admin/rad/requests-list-view.tsx` — SegControl tabs, FilterBar (`/` + debounce), DataTable, Pagination
- Kanban remains behind `?view=kanban` (existing board); no fake CSV / manual-create / bulk bar

### Omitted (no server support — proposed additions)
| UI in reference | Why omitted |
|---|---|
| BulkBar (status / assign / export) | No bulk server actions |
| Export CSV button | Dictionary string only — no export route/action |
| Manual create request | No admin create retail-request action |
| Date / product / linked-conversation filter chips | No matching query params / indexes in list API |
| Source column (web vs WhatsApp) | Not on `RetailRequest` model |
| Density / columns toggles | Chrome-only in reference |

### Screenshots
- Inbox carry: `docs/ui/pilot-r4/r4-inbox-*.png` + `inbox-carry-metrics.json`
- Requests: `docs/ui/pilot-r4/r4-requests-*.png` + `requests-shots.json`
