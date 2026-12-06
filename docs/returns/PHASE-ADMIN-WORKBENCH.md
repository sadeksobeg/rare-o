# Returns — Admin UX workbench (Phase 2)

**Branch:** `feat/returns-admin-workbench`  
**Base:** stacks on `feat/returns-wa-first-secure` (PR #17) when unmerged.

## Scope (plan 2.1–2.4)

1. Overview KPIs/charts split from a dense URL-filtered work queue; whole-row navigation (no heavy «فتح»).
2. Detail page as decision workbench: order match → track/WA tools → quick decisions → photo gallery → real timeline → secondary refund/assignee.
3. Copy track link / open WhatsApp / copy `[RAREOUD-RETURNS]` tag remain visible on detail.
4. Shell nav badge prioritizes overdue, then awaiting-info, then open attention (with tone).

## Rules

- Additive only. No WhatsApp outbound/QR/flag changes.
- Arabic-first logical CSS.

## Gates

`npx tsc --noEmit` · `npm run test:returns-wa-first` · returns phase scripts as present · `npm run test:week3` · `npm run build` when feasible.
