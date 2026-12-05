# Returns — publish checklist (do not run until owner says so)

Order is mandatory. Stop after any failed step.

## 0) Preconditions

- [ ] Legal review of Arabic policy text signed off
- [ ] Shipping markets decided (if EU/UK retail: set every tier ≥$100 to **14** days before `enabled=true`)
- [ ] Ops agreement: who marks shipment **DELIVERED** / sets `deliveredAt`, and within how many hours
- [ ] Branch / image containing `20261205120000_return_policy` ready; **no** other pending migrations on prod (verified 2026-12-05: only this one)

## 1) Fresh production backup (not the dry-run dump)

```bash
# On VPS
docker exec rare-oud-prod-postgres-1 pg_dump -U rareoud -Fc -d rareoud \
  -f /tmp/rareoud-pre-returns-$(date -u +%Y%m%dT%H%M%SZ).dump
docker cp rare-oud-prod-postgres-1:/tmp/rareoud-pre-returns-*.dump /var/backups/rareoud/
ls -lh /var/backups/rareoud/rareoud-pre-returns-*.dump
```

## 2) Migrate first, then deploy code

Prefer migrate-then-traffic so schema exists before new routes hit the DB.

```bash
cd /srv/rareoud   # or your prod checkout

# Confirm pending = return_policy only
docker compose -f docker-compose.prod.yml --env-file .env.production \
  exec -T web npx prisma migrate status

# Apply (expect exactly one: 20261205120000_return_policy)
docker compose -f docker-compose.prod.yml --env-file .env.production \
  exec -T web npx prisma migrate deploy

# Deploy / rebuild web (example — use your normal release path)
docker compose -f docker-compose.prod.yml --env-file .env.production \
  up -d --build web
# OR: ./scripts/deploy.sh   # note: that script migrates after build; if using it, still take backup first
```

If you use `scripts/deploy.sh`, it builds then migrates; that is also fine **after** the fresh backup. Do **not** skip the backup.

## 3) Confirm still disabled

```bash
docker compose -f docker-compose.prod.yml --env-file .env.production \
  exec -T postgres psql -U rareoud -d rareoud -c \
  'SELECT id, enabled, "updatedAt" FROM "ReturnPolicyConfig";'
# expect enabled = false
```

Admin: open `/admin/returns/config` — review copy + tiers; leave **enabled** unchecked.

## 4) Mark exclusions (MTO / engraved only)

In production admin product form, set `returnsExcluded` **only** for made-to-order / customer-spec / engraved pieces.  
Do **not** mark ready stock (Al-Waziri ready units, fixed-price “special” inventory).

## 5) Smoke (no lasting side effects)

```bash
# From laptop / CI against live HTTPS
npm run smoke:prod -- https://rareoud.com
npm run smoke:returns -- https://rareoud.com

# On VPS — wrong-order probe (no ReturnRequest row)
docker compose -f docker-compose.prod.yml --env-file .env.production \
  exec -T web npx tsx scripts/returns-smoke-verify.ts
```

Manual: PDP &lt; $100 = defect cover only; ≥ $100 = correct window; bad order+phone = one opaque message; PDP + `/ar/request` feel as fast as before.

## 6) Enable only after legal OK

Before flipping `enabled`:

- [ ] Legal review signed off; update `content/legal/terms.ar.md` / `terms.en.md` returns section to the approved policy text (they stay on the pre-policy wording while disabled).
- [ ] Shipping markets decided (EU/UK → 14 days for every tier ≥ $100).
- [ ] Ops owns marking shipment **DELIVERED** / `deliveredAt`.

Admin → `/admin/returns/config` → enable → save.  
Sitemap then includes `/returns`; the public page shows full copy.  
Watch logs ~48h. Instant rollback: uncheck **enabled** (no migration rollback needed).

## Rollback

1. Set `enabled = false` in admin (or SQL update).
2. Keep tables; do not DROP.
3. Restore from the **pre-returns** dump only if schema/data corruption (unlikely); prefer disable-first.
