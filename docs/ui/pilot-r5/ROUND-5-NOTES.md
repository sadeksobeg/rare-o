# Round 5 — Detail pattern notes

Branch: `ui/pilot-world-class` · Visual/UI only · No commit/push/deploy.

Reference: `docs/ui/ui-kit/admin-detail.html`.  
Owner checkpoint + shots + matching: `ROUND-5-CHECKPOINT.md`.

## Skinned

| Route | Status | What landed |
|-------|--------|-------------|
| `/admin/requests/[id]` | **done** | DetailBack + DetailHeader (ref/status/times) · DetailStepper · products/customer/activity cards · side rail (customer, WA link, payment/handoff) · status via Menu+Modal note · `RevealPhone` |
| `/admin/deals` | **done** | Round-4 table pattern (SegControl + FilterBar + DataTable + Pagination) |
| `/admin/deals/[id]` | **done** | Detail pattern + deal stepper · confirm payment behind warning Modal · integrity card via `findCatalogDealConflicts` |
| `/admin/wholesale` | **done** | Same list kit as deals |
| `/admin/wholesale/[id]` | **done** | Detail pattern + shipping card (`carrier`, `trackingReference`, `shippedAt`) |
| `/admin/brokerage` | **done** | Kanban kept · ui-kit SegControl/Input filters · `BrokerageTable` (ui-kit DataTable) in Card |
| `/admin/brokerage/[id]` | **done** | DetailBack/Header/Grid/rail skin; existing admin panel + timeline + photos |
| `/admin/customers` | **done** | List kit · masked phone · request/WA counts |
| `/admin/customers/[id]` | **done** | Detail header + SegControl tabs (overview / requests / conversations / notes) · real data only |

## New / shared assets

- `styles/ui-kit.css` — detail CSS (`.rad-dh`, `.rad-dgrid`, `.rad-stp`, `.rad-it`, …)
- `components/ui-kit/detail.tsx`, `modal.tsx` (+ barrel exports)
- `lib/ui/detail-stepper.ts`, `lib/ui/pill-tone.ts`
- `components/admin/rad/request-status-menu.tsx`
- `components/admin/rad/{deals,wholesale,customers}-list-view.tsx`
- `components/admin/rad/customer-detail-tabs.tsx`
- `DealPaymentConfirm` upgraded to Modal confirm (same `adminConfirmDealPaymentAction`)

## Server actions wired (existing only)

| UI | Action / helper |
|----|-----------------|
| Request status Menu → Modal note | `adminTransitionRetailRequestAction` |
| Retrigger / open handoff | `adminRetriggerRetailHandoffAction`, `adminMarkRetailHandoffOpenedAction` |
| Deal confirm payment (Modal) | `adminConfirmDealPaymentAction` → `confirmDealPayment` |
| Deal draft offer | `adminCreateOfferDraftFromDealAction` |
| Deal integrity card | `findCatalogDealConflicts` (read-only warning; shows when hits exist) |
| Wholesale ops card | existing `AdminWholesaleControls` (unchanged actions) |
| Customer edit / notes | existing `CustomerEditForm` / `CustomerNotesForm` |
| Brokerage actions | existing `BrokerageAdminPanel` |

## Omitted (and why)

| Feature from reference / wish list | Why omitted |
|------------------------------------|-------------|
| Assignee / «المسؤول» picker on request rail | No assignee field or assign server action |
| Internal note composer on detail activity | No generic admin-note create action on retail/deal (status note only via transition Modal) |
| BulkBar / CSV export on deals·wholesale·customers | No bulk/export server actions |
| Fake receipt reference field on payment Modal | `confirmDealPayment` takes `dealId` + admin only — no receipt ref param |
| Invented customer stats beyond requests/WA | Only real `_count` / conversation data |
| Deal stepper «accepted» / «completed» extras beyond `getStatusSequence` | Sequence helper already used by StatusStepper — not inventing steps |

## Parent follow-through (after this subagent)

- Brokerage filters → ui-kit `SegControl` + `Input`; table → `components/admin/rad/brokerage-table.tsx`
- `#main-content` padding no longer overrides `.rad-page` (32px desktop)
- Shots + matching table landed in `ROUND-5-CHECKPOINT.md` / `docs/ui/pilot-r5/r5-*.png`

## Verify

```bash
npx tsc --noEmit
```

Result this round: **pass** (exit 0).
