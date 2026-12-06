# Returns Phase B — additive migration note

## Migration

`prisma/migrations/20261206140000_returns_phase_b_control_center`

Adds only:

### `Product`
- `returnCustomWindowDays` (nullable int) — optional change-of-mind override; ignored when `returnsExcluded`

### `ReturnPolicyConfig`
- `showOnPdp`, `photosEnabled`, `maxPhotos`
- `inspectSlaDays`, `refundSlaDays`, `slaWarnPercent`
- `alertBadgeEnabled`, `alertEmailEnabled` (email is a soft flag; real mail is Phase D)
- `draftPayload`, `previousPayload` (JSONB)
- `draftUpdatedAt`, `publishedAt`

### `ReturnReplyTemplate` (new table)
- Editable bilingual reply templates; seeded idempotently from built-in defaults

No DROP / no destructive ALTER. Safe for dry-run then apply.

## Deploy dry-run (parent / ops — do not SSH from this agent)

```bash
# After DB backup:
npx prisma migrate diff \
  --from-migrations prisma/migrations \
  --to-schema-datamodel prisma/schema.prisma \
  --shadow-database-url "$SHADOW_DATABASE_URL"

# On a restore of production dump:
npx prisma migrate deploy
```

Confirm after apply:

```sql
SELECT column_name FROM information_schema.columns
WHERE table_name = 'ReturnPolicyConfig'
  AND column_name IN ('draftPayload','previousPayload','slaWarnPercent');

SELECT column_name FROM information_schema.columns
WHERE table_name = 'Product' AND column_name = 'returnCustomWindowDays';

SELECT COUNT(*) FROM "ReturnReplyTemplate";
```

## Behaviour

- Storefront / PDP / eligibility read **published** columns + tiers only.
- Control Center edits write **draft** first; **Publish** copies live → previous, then applies draft → live.
- **Restore previous** parks current live as draft and reapplies previous.
- Support role: view Control Center; cannot save draft/publish/restore/templates/exceptions (`FORBIDDEN`).

## Deferred (not this migration)

- Real email / WhatsApp alert delivery
- Phase C customer returns UX
- Phase D reports + audit export UI
- True business-day calendar for SLA
