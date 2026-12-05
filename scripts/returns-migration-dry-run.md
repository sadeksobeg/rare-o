# Returns migration — dry-run & deploy plan

## Column safety

| Change | Null / default | Fast ADD (PG 11+) |
|--------|----------------|-------------------|
| `Product.returnsExcluded` | `NOT NULL DEFAULT false` | Yes (constant default) |
| `RetailRequest.returnPolicySnapshot` | nullable `JSONB` | Yes |
| New `Return*` tables + events + refund fields | CREATE IF NOT EXISTS | N/A |

No DROP. No rewrite of existing row data.

## Production vs local (verified 2026-12-05)

| | Production (`rareoud.com`) | Local before returns |
|--|--|--|
| `prisma migrate status` | **43 migrations, up to date** | Was behind by 4 |
| Last applied | `20261204140000_depth_field_presentation` | (varied) |
| `20261205120000_return_policy` | **not present** | applies as the **only** new migration when prod dump is used |

**Prod dump dry-run (2026-12-05):** restored `rareoud_prod_dryrun` from production `pg_dump`; `migrate deploy` applied **only** `20261205120000_return_policy`. Seed: `enabled=false`, tiers 0/4/7/14. Old `RetailRequest`/`Product` queries still returned rows.

## Dry-run steps (production dump)

```bash
# On VPS — dump inside postgres container, then docker cp to host
docker exec rare-oud-prod-postgres-1 pg_dump -U rareoud -Fc -d rareoud -f /tmp/rareoud-prod.dump
docker cp rare-oud-prod-postgres-1:/tmp/rareoud-prod.dump /tmp/rareoud-prod.dump

# Locally — restore into a throwaway DB, never the live DB
docker cp rareoud-prod.dump rare-oud-postgres:/tmp/rareoud-prod.dump
docker exec rare-oud-postgres psql -U rareoud -d postgres -c "DROP DATABASE IF EXISTS rareoud_prod_dryrun; CREATE DATABASE rareoud_prod_dryrun OWNER rareoud;"
docker exec rare-oud-postgres pg_restore -U rareoud -d rareoud_prod_dryrun --no-owner --no-acl /tmp/rareoud-prod.dump
DATABASE_URL="postgresql://…/rareoud_prod_dryrun" npx prisma migrate deploy
```

## Deploy sequence (when owner approves — not yet)

1. `pg_dump` production (backup).
2. Deploy code **without** flipping storefront traffic if you prefer migrate-first; then `prisma migrate deploy` on production (expect **one** pending: `20261205120000_return_policy`).
3. Confirm `ReturnPolicyConfig.enabled = false`.
4. **In production admin** `/admin/returns/config`: review Arabic/English copy; replace tiers if needed (seed is 4/7/14).
5. **Mark `returnsExcluded` only for true made-to-order / engraved / customer-spec pieces** — from production admin product form. Do **not** mark ready stock (including Al-Waziri units and “special” ready inventory).
6. Smoke: product &lt; $100 shows defect cover only; ≥ $100 shows window; return form requires order+phone; admin queue opens.
7. Flip `enabled = true` only after legal review of the final Arabic policy text.

## Rollback

- Set `enabled = false` immediately (hides PDP panel).
- Do not DROP tables in an emergency; schedule a follow-up if needed.
