# Round 5.1 — checkpoint (NOT a Round 5 re-approval)

Branch: `ui/pilot-world-class` · local only · no push/deploy · WhatsApp flags unchanged (`false`).

Owner Round 5 rejection → one shared fix pass. **Stop for written approval.**

## Root causes

| | Fix | Gate |
|---|---|---|
| **A. Hidden first desktop row** | DataTable `stickyTop` default **0** (was 60 under `#main-content` scrollport) | `first-row-gate.json` → **pass**, failCount **0**, 8/8 checked (admin requests/customers/brokerage + `/dev/ui-kit/requests`, dark+light 1440). First row top == thead bottom; heights 62; counts match. |
| **B. Lavender / unthemed legacy** | Token bridge under `.ro-portal[data-portal=admin][data-theme=dark\|light]` remaps `--ro-*` / `--bg-*` → `--rad-*`; brokerage kanban CSS + StatusBrief on rad tokens; light `--rad-btn: #32104f`; dark `--rad-tx3` raised for AA | Lavender hits **0**. Contrast remaining **19** (gate alpha-blend + avatar skip); samples in JSON — **lavender family cleared**. |
| **C. Light/dark DetailHeader** | Removed `rad-rise` from `DetailHeader`; `.rad-dh` explicit `color: var(--rad-tx)`; shots wait for finite animations only (ignore infinite ping) | Payment modal + details captured both themes. |

## Fixes 1–8

1. `bare` on NegotiationThread / AdminWholesaleControls / CustomerEditForm — one heading per Card.
2. Masked phones: `<bdi dir="ltr" style={{unicodeBidi:'isolate'}}>` in RevealPhone + list cells.
3. Customer edit: masked until إظهار / تغيير الرقم; ui-kit Input borders.
4. `formatRequestCountLabel` → طلب واحد / N طلباً / طلبات.
5. Brokerage filters: compact Input placeholders + small search.
6. Payment confirm: 18px gap under primary; modal open shots; nowrap on dim dates.
7. Primary buttons: dark cream / light deep purple (`--rad-btn`).
8. `/` hint hidden ≤900px (`.rad-sin kbd`).

## `/dev/ui-kit/*`

Routes: `requests|deals|wholesale|customers|brokerage` — in-memory fixtures, `notFound()` in production, outside nav. Requests rows mirror HTML `R` (`RO-1042`…).

## Matching (`/dev/ui-kit/requests` vs `ui-kit/ref`)

| Theme | Full ≤2% | Sidebar ≤3% | Topbar ≤3% | Page-head ≤3% | List-card ≤3% | Geometry ±2px |
|---|---|---|---|---|---|---|
| dark | **6.78%** | 2.21% ✓ | 2.47% ✓ | **10.27%** | **9.24%** | 60/268/**32**/62 ✓ |
| light | **7.72%** | 2.39% ✓ | 2.32% ✓ | **9.73%** | **10.36%** | same ✓ |

Chrome geometry is green. Content regions still over threshold: reference HTML still has **checkbox + مصدر** columns (omitted by owner — no server support); status taxonomy / SegControl labels differ from the static PNG; shell chrome (notifications, Next) ≠ static art. Numbers reported honestly — **not** claimed as pass.

## Shots (`docs/ui/pilot-r51/`)

- Payment modal OPEN: `r51-deal-payment-modal-open-{dark|light}-1440-ar.png` + dark-390
- Request detail light 1440; all details dark 390
- Requests list light 1440
- `/dev/ui-kit/*` dark+light 1440
- Gates: `first-row-gate.json`, `lavender-contrast-gate.json`, `matching/REQUESTS-MATCHING.json`

## Still omitted (proposed only)

BulkBar, CSV, manual create, date/product/linked chips, source column, assignee, receipt-ref field.

`npx tsc --noEmit` clean. Next Issues: 0 on sampled routes in prior Round 5 check (re-verified via capture without overlay).
