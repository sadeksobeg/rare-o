# Round 5 — checkpoint (carry 1–6 + detail pattern)

Branch: `ui/pilot-world-class` · local only · no push/deploy · WhatsApp flags unchanged (`false`).

## Carry into Round 5 (approved Round 4 fixes)

| # | Item | Result |
|---|---|---|
| 1 | Purple input fill | Portal + ui-kit fields → `--rad-surface2`. Gate `scripts/pilot-r5-input-bg-gate.mjs` → **24/24 pass**, `failCount: 0` |
| 2 | SegControl nowrap + scroll + edge fade | Status tabs no wrap; horizontal scroll; indicator on scroll/resize |
| 3 | جدول \| كانبان | Compact segmented toggle beside title (not full-width) |
| 4 | Phone mask | List: `formatMaskedPhone`; detail: `RevealPhone` (إظهار) |
| 5 | Hide Next N in shots | `pilot-hide-next-indicator.mjs` on all capture runs |
| 6 | Desktop requests shots + matching | See table below |

Omitted (proposed only, **not** built): BulkBar, CSV export, manual create, date/product/linked chips, source column.

## Geometry fix (matching)

`#main-content` ID padding (`1.25rem` / 20px) was beating `.rad-page` (`32px`). Skipped for `.rad-page` in `globals.css`. **page-padding-inline: 32 / 32 (pass).**

## Matching vs `ui-kit/ref/admin-requests-list-*.png` (1440)

| Theme | Full-page (≤2%) | Sidebar (≤3%) | Topbar (≤3%) | Page-head (≤3%) | List-card (≤3%) | Geometry ±2px |
|---|---|---|---|---|---|---|
| dark | **6.176% fail** | 2.183% pass | 2.144% pass | **10.31% fail** | **3.483% fail** | all pass (60 / 268 / **32** / 62) |
| light | **6.983% fail** | 2.354% pass | 2.073% pass | **9.868% fail** | **3.999% fail** | all pass |

Content deltas are expected: live rows/counts vs fixture art in the ref PNGs. Chrome geometry is green after the padding fix. Diffs: `docs/ui/pilot-r5/matching/`.

## Round 5 scope delivered

Detail pattern (`DetailHeader` / `DetailStepper` / `DetailGrid` / `Modal` / `RevealPhone`):

| Screen | List | Detail |
|---|---|---|
| AD-04 requests | ui-kit list + mask + جدول\|كانبان | DetailHeader + status Menu/Modal + RevealPhone |
| AD-05 deals | ui-kit list (empty locally: all rows ui-hidden seed) | Detail + **payment-confirm Modal** (`DealPaymentConfirm`) — shot via direct ID |
| AD-06 wholesale | ui-kit list (same: seed-hidden empty) | DetailHeader + RevealPhone — shot via direct ID |
| Brokerage | Kanban kept + ui-kit SegControl/Input filters + DataTable | DetailHeader |
| AD-10 customers | ui-kit list + masked phones | DetailHeader + RevealPhone |

`tsc --noEmit` clean. Next Dev issue badge: **0** on sampled Round 5 routes (requests/deals/wholesale/brokerage/customers + deal detail).

## Shots (`docs/ui/pilot-r5/`)

**Lists** (dark+light × 1440+390): `r5-{requests,deals,wholesale,brokerage,customers}-*-ar.png`

**Details** (dark+light × 1440):  
`r5-request-detail-*`, `r5-customer-detail-*`, `r5-brokerage-detail-*`,  
`r5-deal-detail-*`, `r5-deal-detail-payment-*` (awaiting_payment + confirm modal chrome),  
`r5-wholesale-detail-*`

Note: deals/wholesale **list** empty states are correct under `uiVisible*` (seed/demo titles hidden). Detail shots used direct IDs so the pattern is reviewable.

## Stop

Awaiting owner review. No further Round 5 pages / Round 6 until written OK.
