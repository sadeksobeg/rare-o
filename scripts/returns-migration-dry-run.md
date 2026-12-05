# Returns migration dry-run (operator checklist)

Local Docker Desktop was **off** during agent verification (2026-12-05); `localhost:5440` unreachable. Run this before production.

## Column safety (confirmed in SQL)

| Change | Null / default | Fast ADD (PG 11+) |
|--------|----------------|-------------------|
| `Product.returnsExcluded` | `NOT NULL DEFAULT false` | Yes (constant default) |
| `RetailRequest.returnPolicySnapshot` | nullable `JSONB` | Yes (nullable) |
| New tables `ReturnPolicy*` / `ReturnRequest*` / `ReturnRequestEvent` | CREATE IF NOT EXISTS | N/A |
| `ReturnRequest.refundAmount` / `refundedAt` / `refundedByAdminId` | nullable | In CREATE |

No DROP. No rewrite of existing row data.

## Dry-run steps

```bash
# 1) Dump production (on VPS)
pg_dump -Fc -d "$DATABASE_URL" -f /tmp/rareoud-$(date +%F).dump

# 2) Restore into a throwaway DB
createdb rareoud_migrate_test
pg_restore -d rareoud_migrate_test /tmp/rareoud-YYYY-MM-DD.dump

# 3) Point migrate at the copy only
DATABASE_URL="postgresql://…/rareoud_migrate_test" npx prisma migrate deploy

# 4) Smoke
psql "$DATABASE_URL" -c '\d "Product"' | grep returnsExcluded
psql "$DATABASE_URL" -c '\d "RetailRequest"' | grep returnPolicySnapshot
psql "$DATABASE_URL" -c '\dt "Return*"'
```

## Backward-compatible with old app code

- New columns have defaults / are nullable → old binaries ignore them.
- New tables unused until new code ships.
- Keep `enabled = false` until exclusions + copy review.
