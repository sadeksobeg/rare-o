# Round 4 → 5 carry (no extra stop)

## Fixes

1. **Purple input fill** — `globals.css` portal dark inputs now use `--rad-surface2` (never `#4c4666`). Kit fields (`.rad-sin` / `.rad-inp` / `.rad-txa` / `.rad-slc`) force surface2 + autofill neutralize under `[data-portal=admin|trader]`. Gate: `scripts/pilot-r5-input-bg-gate.mjs` → **24/24 pass**, `failCount: 0` (`input-bg-gate.json`).
2. **SegControl** — nowrap tabs, `overflow-x:auto`, hidden scrollbar, edge fades, indicator re-placed on scroll/resize. Metric: `جاهز للتحويل11` → `whiteSpace: nowrap`, height 28.
3. **Kanban toggle** — compact `جدول | كانبان` seg beside title (not full-width button).
4. **Phone mask** — list uses `formatMaskedPhone` (`+963 9•• ••• 003`); detail uses `RevealPhone` (إظهار/إخفاء).
5. **N indicator** — `scripts/pilot-hide-next-indicator.mjs` injected in capture runs.

## Shots

- `r5-requests-{dark|light}-{1440|390}-ar.png`
- `requests-carry-metrics.json`

## Still omitted (proposed only)

BulkBar, CSV export, manual create, date/product/linked chips, source column.
