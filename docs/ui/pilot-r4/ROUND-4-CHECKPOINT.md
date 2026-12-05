# Round 4 — first checkpoint (carry 0–6 + foundation + AD-04 list)

Branch: `ui/pilot-world-class` · local only · no push/deploy · WhatsApp flags unchanged (`false`).

## 0) Next.js «1 Issue» on `/admin/inbox`

| | |
|---|---|
| **Message** | React: *Each child in a list should have a unique "key" prop* (from `RadInboxShell` / list+thread slots rendered as siblings into a CSS grid) |
| **Cause** | Unkeyed fragment children / slots under the inbox shell; Next Dev overlay surfaced it as «1 Issue» |
| **Fix** | Keyed slots (`rad-ib-list-slot` / `rad-ib-thread-slot` with `display: contents`) + keys on thread/context/select panes |
| **Gate** | `scripts/pilot-r4-capture-next-issue.mjs` → `issueCount: 0` on inbox; same on requests (`requests-shots.json`) |

Acceptance from now: **zero** Next Dev issues on every in-scope route.

## 1–6) Inbox carry (into Round 4 start)

Verified in DOM + shots (`inbox-carry-metrics.json`):

1. Cream logo `/brand/logo-cream.png` (32×32) on dark sidebar  
2. Empty preview → `لا رسائل نصية`; no `—` dash rows; empty time hidden  
3. Empty thread → rings + `لا رسائل في هذه المحادثة بعد`  
4. Full-bleed: `.rad-page` padding `0` when `.rad-ibx` present; panes fill under topbar  
5. Select hint renders `J و K` via `<bdi>` (no `Kg J`)  
6. `BusinessContextPanel` → `rad-rec rad-rec-static`

Shots: `r4-inbox-list|thread-{dark|light}-{1440|390}-ar.png`

## Foundation

`components/ui-kit/` + `styles/ui-kit.css` (imported from `globals.css`). Notes: `FOUNDATION-NOTES.md`.

## AD-04 قائمة الطلبات

- Skin matches list pattern: page head, SegControl status tabs + counts, FilterBar (`/` + debounce → URL `q`), sort chip, DataTable (avatar, product thumb, Pill status, value, handoff, date), Pagination, `loading.tsx` skeletons.
- Kanban kept behind `?view=kanban` only.
- **Omitted (no server support — proposed):** BulkBar, CSV export, manual create, date/product/linked chips, source column.

Shots: `r4-requests-{dark|light}-1440-ar.png`, `r4-requests-dark-390-ar.png`  
`tsc --noEmit` clean.

## Stop

Awaiting owner review vs `admin-requests-list.html` / `ref/admin-requests-list-*.png`. No further Round 4 pages until written OK.
