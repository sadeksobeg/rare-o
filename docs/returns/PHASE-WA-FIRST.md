# Returns — WA-first Phase 1

**Branch:** `feat/returns-wa-first-secure`  
**Locked:** Manual WhatsApp only (copy track link / open wa.me prefilled). No server outbound WhatsApp. No QR/connect/flag changes.

## What changed

- Public eligibility checker and track-by-ref+phone fail closed (no order lines/prices).
- Storefront `/returns` is policy + process + tagged WA handoff (`[RAREOUD-RETURNS]`).
- Product care seal opens the same WA handoff (no public create/verify).
- Additive `ReturnRequest.publicToken` + `/returns/t/[token]` timeline.
- Admin: search retail by reference → create return → copy track link / open WA (audited).

## Migration

`20261206160000_return_request_public_token`

## Tests

`npm run test:returns-wa-first`

## Deferred (follow-up)

- Full queue redesign (split attention/inbox columns, richer badges).
- Token-gated shipping PDF download UI on the track page.
- Customer message thread on token track (optional).
