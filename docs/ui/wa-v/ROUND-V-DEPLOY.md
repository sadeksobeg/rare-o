# WA-V — production deploy (COMPLETE)

**Date:** 2026-11-11  
**Branch / SHA:** `wa/v-overlay-layout` @ `b3913446ce7c151ed0d77a4e47849151336f7480`  
**Host:** `72.62.155.198` (`/srv/rareoud`) · compose `rare-oud-prod` · image `rare-oud-web:prod`  
**Owner approval:** written — UI-only, no migrations  
**Rollback tag:** `rare-oud-web:pre-wa-v-20261111-134847`  
**Pre-deploy dump:** `/var/lib/rareoud/backups/rareoud-pre-wa-v-20261111-134745.dump`

## Status

**DEPLOYED.** Resume script finished with `=== DONE WA-V RESUME ===`. Worker left untouched. No Prisma migrate.

### Completed
| Step | Result |
|------|--------|
| SSH restored (VPN clear) | OK |
| `pg_dump` pre-image | dump path above |
| Rollback image tag | `rare-oud-web:pre-wa-v-20261111-134847` |
| Build + `up -d web` only | web healthy on `127.0.0.1:3010` |
| `skip_prisma_migrate=1` | confirmed |
| Smoke `/api/health` | `200` `ready:true` |
| Admin login page | `200` |
| Permissions-Policy | `camera=(self), microphone=(self), geolocation=()` |
| QR seed (`wa-v-seed-quick-replies`) | `added:8` / DB count `WhatsAppQuickReplyTemplate` = **8** |
| Env guard | `WHATSAPP_CONNECT_ON_START=false` (unchanged); outbound left as pre-existing prod value |

### Not in this ship
- Cosmetic nits a–d → W3
- CHAT-F1 ownership / poll / composer fixes → branch `chat/f1-fixes` (separate approval)
- Worker rebuild / WhatsApp QR scan / outbound policy change

## Smoke notes (seen)
- Health JSON ready with db/authSecret/databaseUrl true.
- Permissions-Policy header present once on login response.
- Eight Arabic quick-reply templates present after idempotent seed.

## Rollback (if needed)
```bash
cd /srv/rareoud
docker tag rare-oud-web:pre-wa-v-20261111-134847 rare-oud-web:prod
docker compose -p rare-oud-prod up -d web
# dump restore only if data corruption (not expected for UI-only):
# pg_restore from rareoud-pre-wa-v-20261111-134745.dump
```
