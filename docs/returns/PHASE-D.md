# Returns Phase D — reports, export, email notify, audit

## Scope

- Admin **reports** at `/admin/returns/reports` (by product, reason, resolution, refunds, assignee)
- Deepened **CSV export** (board + reports + audit); support export hides customer columns by default
- Optional **email / webhook notify** (disabled by default; no PII in payloads)
- **Audit trail** at `/admin/returns/audit` with before/after values for policy publish/restore and key request actions

No payment/order logic changes. No WhatsApp outbound/QR/connect. Prefer **no migration** (reuse `AdminAuditLog.metaJson`).

## Feature / env gates

| Name | Env / flag | Default |
|------|------------|---------|
| Ops email transport | `RETURNS_OPS_EMAIL_TO` + `RESEND_API_KEY` and/or `RETURNS_OPS_WEBHOOK_URL` | unset → no send |
| Policy toggle | Control Center `alertEmailEnabled` | **false** |
| Force bypass | `RETURNS_OPS_EMAIL_FORCE=1` | off |
| Large refund notify | `RETURNS_LARGE_REFUND_USD` | `1000` |

Send only when transport is configured **and** (`alertEmailEnabled` **or** `RETURNS_OPS_EMAIL_FORCE`). Payloads: reference, claimKind, status, optional amountUsd — never name/phone/email/photos.

## Routes / surfaces

| Surface | Path |
|---------|------|
| Reports | `/admin/returns/reports` |
| Audit | `/admin/returns/audit` |
| Board CSV | `/api/admin/returns-export` |
| Reports CSV | `/api/admin/returns-reports-export` |
| Audit CSV | `/api/admin/returns-audit-export` |

## Migration

**None.** Before/after stored in existing `AdminAuditLog.metaJson`.

## Tests

```bash
npm run test:returns-phase-d
```

Also keep prior gates: policy, baseline, phase-a/b/c, retail-identity, week3, tsc, lint, build.

## Deferred

- True business-day SLA calendar + scheduled SLA-overdue email digests (needs cron)
- Owner UI for support refund limit / large-refund threshold (env soft defaults for now)
- WhatsApp alert channel (owner mandate required)
- Photo retention delete (owner-only) — not invented here
