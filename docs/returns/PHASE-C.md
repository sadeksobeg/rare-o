# Returns Phase C — customer UX (`returnsUiV2`)

## Scope

Customer-facing returns experience behind feature flag **`returnsUiV2`**:

- `/[lang]/returns` eligibility checker (retail order ref + phone)
- Track return by **RR** reference + phone (timeline, messages, next-step hint)
- Shipping instructions **PDF** download (opaque verify)
- Mobile-first, Arabic-first + EN
- Legacy `/returns` policy page remains the default until the flag is enabled

No payment/order logic changes. No WhatsApp outbound/QR/connect flags. Prefer **no migration** (customer messages reuse `ReturnRequestEvent.kind = CUSTOMER`).

## Feature flag

| Name (docs)   | Env var                         | Default |
|---------------|----------------------------------|---------|
| `returnsUiV2` | `NEXT_PUBLIC_RETURNS_UI_V2=1`    | **off** |

Code: `RETURNS_UI_V2` in `lib/features.ts`.

### Enable after smoke (parent / deploy-time)

1. Confirm Phase C smoke on staging/preview with the flag **on** for that environment only.
2. Set on the Node host (build-time for Next.js public flags):

```bash
# .env / hosting env — then rebuild & redeploy the Next app
NEXT_PUBLIC_RETURNS_UI_V2=1
```

3. Redeploy so the client bundle inlines the flag.
4. Smoke: `/ar/returns` shows eligibility + track tabs; with flag unset, legacy policy page returns.
5. Do **not** enable on production until smoke passes. Rollback = remove/unset the var and redeploy.

Hostinger / VPS: use the same env replace used for other `NEXT_PUBLIC_*` flags, then a fresh Node build.

## Routes / surfaces

| Surface | Path / action |
|---------|----------------|
| Page switch | `app/(storefront)/[lang]/returns/page.tsx` |
| Eligibility | `checkReturnEligibilityAction` |
| Track | `trackReturnRequestAction` |
| Customer reply | `postCustomerReturnMessageAction` |
| Shipping PDF | `POST /api/returns/shipping-instructions` |

Opaque verify: failed reference/phone → single `ORDER_VERIFY_FAILED` (same pattern as create). Rate limit: baseline `verifyMaxAttempts` / `verifyWindowMinutes` (5 / 15m).

## Migration

**None.** Additive event kind `CUSTOMER` only (string column already).

## Tests

```bash
npm run test:returns-phase-c
```

Also keep prior gates: policy, baseline, phase-a, phase-b, retail-identity, week3, tsc, lint, build.

## Deferred

- Browser screenshots / Lighthouse mobile CI (optional; run manually if browser available)
- Arabic glyph embedding inside the PDF (PDF body is EN/Latin for carrier portability; Arabic copy remains on the track UI)
- Real email/WhatsApp customer notify (Phase D / separate mandate)
