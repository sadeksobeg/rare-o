# Returns Phase A — additive migration note

## Migration

`prisma/migrations/20261206120000_return_request_assignee`

Adds only:

- `ReturnRequest.assigneeAdminId` (nullable text)
- `ReturnRequest.assigneeName` (text, default `''`)
- index `(assigneeAdminId, status)`

No DROP / no destructive ALTER. Safe for dry-run then apply.

## Deploy dry-run

```bash
npx prisma migrate diff --from-migrations prisma/migrations --to-schema-datamodel prisma/schema.prisma --shadow-database-url "$SHADOW_DATABASE_URL"
# or on a restore of production dump:
npx prisma migrate deploy   # after backup
```

## Soft env (no migration)

`RETURNS_SUPPORT_REFUND_LIMIT_USD` — optional support refund ceiling (default `500`).

## Statuses

New string statuses are **added** in app code only (DB column remains free text):

`AWAITING_INFO`, `AWAITING_ITEM`, `REFUNDED`
