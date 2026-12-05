# Production Security Closure — 2026-12-01

Strictly limited closure for audit finding **F1** and companion hardening.  
**No real WhatsApp sends. Worker untouched. WhatsApp env flags not flipped.**

---

## Identifiers

| Item | Value |
|------|--------|
| Commit SHA | `06304ecb2b55a246b59b2c3537f3a7eb977247f7` (`06304ec`) |
| Branch | `storefront/storytelling` (pushed to `origin`) |
| Deploy / health SHA | `06304ec` |
| Built at (prod) | `2026-12-01T09:41:15Z` |
| Pre-release DB dump | `/var/lib/rareoud/backups/rareoud-pre-release-20261201-094114.dump` |
| Rollback image | `rare-oud-web:pre-release-20261201-094114` |
| Env backup (pre key rotate) | `/var/lib/rareoud/backups/env.production.pre-keyrotate-20261201-094943` |
| Worker container | **unchanged** (`e30ed455…` started `2026-11-15T15:22:42Z`) |

---

## What shipped

1. **F1 — `POST /api/admin/customer-notes`:** unauth → **401 JSON** (no `adminLoginPath()` / no `/e/…` leak)
2. **Middleware:** Arabic locale rewrite marker (`x-ro-locale-rewrite`) to stop `/` ↔ `/ar` loop in dev
3. **Trader cursor API:** `getTraderSessionDb()` (active + pwv)
4. **Smoke / session / media / axe tooling** aligned with stealth login + path-based locale
5. Support-console audit UX preserved in the same commit (not discarded)

---

## ADMIN_LOGIN_KEY rotation

| Check | Result |
|-------|--------|
| New secret generated | Yes (openssl; length 64 in container) |
| Fingerprint changed | Yes (`942d21197ac8…` → `44ca61ba253d…`) |
| Previous value reused | **No** |
| Old `/e/<previous>` | **404**, login markers = 0 |
| New `/e/<current>` | **200**, login form markers present |
| Secret printed in this report | **No** |

Owner: use the new stealth URL from the VPS `.env.production` (support/ops only). Do not paste it into chat logs.

---

## Production re-tests (post-deploy + rotate)

| Check | Result |
|-------|--------|
| `POST /api/admin/customer-notes` (unauth) | **401** `{"error":"Unauthorized"}` — **no Location `/e/`** |
| `GET /api/admin/audit-export` | 401 |
| `GET /api/admin/command-search` | 401 |
| `POST /api/admin/presence` | 401 |
| `POST /api/admin/suggest-en` | 401 |
| `GET /admin/login` | **404** (stealth) |
| `/api/health` | ok, sha `06304ec` |
| `/api/ready` | ready:true |
| Security headers (home) | HSTS, CSP, XFO, nosniff, Referrer present |
| Storefront `/` AR | 200 |
| Storefront `/en` | 200 |
| `/catalog` | 200 |
| `npm run smoke:prod -- https://rareoud.com` | **PASS** |

---

## WhatsApp (explicit)

| Item | Status |
|------|--------|
| Real message sends this closure | **None** |
| QR / connect attempt | **None** |
| `WHATSAPP_CONNECT_ON_START` | left **`false`** |
| `WHATSAPP_OUTBOUND_ENABLED` | left **`true`** (unchanged standing prod setting) |
| Worker restarted | **No** |
| Heartbeat | still disconnected/stale observe-only — **not remediated in this closure** |

---

## Remaining risks (not blockers for F1 closure)

1. WhatsApp worker heartbeat still ERROR/stale — needs a **separate** written ops decision (no send/connect in this round).
2. Authenticated end-to-end portal click-through on prod was not re-run (credentials not required for F1 closure).
3. Local uncommitted leftovers only: `docs/launch/PRELAUNCH-GATE-20261130.md` touch + `f1-trader-390-composer.png` (not part of this ship).

---

## Verdict

| Gate | Status |
|------|--------|
| Local tests (prior green bar + this commit) | PASS |
| Production deployment | PASS (`06304ec`) |
| Security vulnerability F1 | **FIXED on production** |
| Admin secret rotation | **DONE** |
| Production smoke | PASS |
| WhatsApp real send | none |
| Vision / Project A | untouched |

**Production Security Closure: COMPLETE for the agreed scope.**  
STOP — no further development phases started from this report.
