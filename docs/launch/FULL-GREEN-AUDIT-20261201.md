# Full green audit — 2026-12-01

**Goal:** Audit → fix → close evidence green (local + production smoke).  
**WhatsApp rule for this round:** **NO real sends**, no inbox reply, no QR, no prod env flip of connect/outbound. Local safety suites + heartbeat observe-only on prod.

| Field | Value |
|-------|--------|
| Local branch | `storefront/storytelling` |
| Local HEAD (freeze) | `e7a404260530164915d028c8cea99ebf32476150` |
| Working tree | Uncommitted support-console + security fixes from this round |
| Prod site | https://rareoud.com |
| Prod health SHA | `e7a4042` (builtAt 2026-11-30T06:56:44Z) — matches freeze HEAD |
| Prod ready | `ready:true` (db, authSecret, databaseUrl) |
| WA heartbeat (observe only) | `state:ERROR` / stale / `outboundEnabled:true` — **observe only, no send this round** |
| Test accounts (prod auth nav) | Not provided this round → unauth smoke + local domain/security suites |
| Destructive data ops | **None** |
| Real WhatsApp outbound in this round | **None** |

---

## Phase 0 — Freeze

| Check | Result | Notes |
|-------|--------|-------|
| Local `git rev-parse HEAD` | PASS | `e7a4042…` (+ working-tree fixes) |
| Prod `/api/health` | PASS | `ok:true`, db up, build `e7a4042` |
| Prod `/api/ready` | PASS | `ready:true` |
| Prod `/api/wa-heartbeat` observe-only | PASS (observe) | ERROR/stale; outboundEnabled true; **no send actions** |
| No destructive migrations / data deletes | PASS | Policy locked for round |

---

## Phase 1 — Local green bar

| Suite | Result | Notes |
|-------|--------|-------|
| `tsc --noEmit` | PASS | Final re-run |
| `next lint` (touched support files) | PASS | No ESLint errors |
| `check:ar-enums` | PASS | 34 labels |
| `test:security-storage` | PASS | |
| `test:f3-2fa` | PASS | 8/8 |
| `test:f3-upload` | PASS | |
| `test:f5-security` | PASS | IDOR + lockout + SVG |
| `test:wholesale-security` | PASS | |
| `test:week3` | PASS | 63/63 |
| `test:brokerage-media-security` | PASS | 12/12 HTTP ownership (cleanup fixed) |
| `test:session-invalidation` | PASS | 11/11 (expects stealth `/e/…` login) |
| `test:whatsapp-outbound-safety` | PASS | code paths only — no real send |
| `test:deals-flow` | PASS | 20/20 |
| `test:wholesale-phases` | PASS | 21/21 |
| `test:brokerage-flow` | PASS | 21/21 |
| `test:stock` | PASS | 11/11 |
| `test:shipping-engine` | PASS | 3906 assertions |
| `test:shipping-rates` | PASS | |
| `test:shipping-db` | PASS | 556 assertions |
| `test:shipping-shipments` | PASS | 36/36 |
| `test:retail-fulfillment` | PASS | 35/35 |
| `test:retail-order-page` | PASS | 19/19 |
| `test:retail-identity` | PASS | 25/25 |
| `test:trader-ops` | PASS | 37/37 |
| `test:staff` | PASS | 34/34 |
| `test:oud-geometry` | PASS | 30/30 |
| `test:d1-axe` | PASS | 40 public/login scans, 0 serious/critical (after AR loop fix) |

---

## Phase 2 — Security deep pass

| Check | Result | Notes |
|-------|--------|-------|
| Portal session isolation | PASS | week3 JWT cross-reject + middleware |
| Admin login stealth `/admin/login` → 404 | PASS | local + prod |
| Unauth admin APIs → 401 | PASS | audit-export, command-search, presence, suggest-en |
| Support RBAC gates | PASS | `test:staff` |
| IDOR suites | PASS | week3 / wholesale / brokerage media |
| Upload / 2FA / storage gates | PASS | |
| Security headers (prod) | PASS | HSTS, CSP nonce+strict-dynamic, XFO DENY, nosniff, Referrer, Permissions |
| No e-payment paths | PASS | WhatsApp / token invoice model unchanged |
| WA: no send exercised this round | PASS | policy + outbound-safety only |
| Trader messages cursor DB session | PASS | uses `getTraderSessionDb` (pwv/active) |
| Customer-notes unauth (local) | PASS | **401 JSON** (no login-path leak) |

### Findings → fixes

| ID | Sev | Finding | Fix | Re-proof |
|----|-----|---------|-----|----------|
| F1 | **High** | Unauth `POST /api/admin/customer-notes` redirected to `adminLoginPath()`, leaking `ADMIN_LOGIN_KEY` in `Location` (confirmed on **prod** before fix) | Return `401` JSON — never `adminLoginPath()` from API ([`app/api/admin/customer-notes/route.ts`](app/api/admin/customer-notes/route.ts)) | Local POST → 401; **prod still old until deploy** |
| F2 | Medium | `/api/trader/messages/cursor` used JWT-only session (skipped pwv/active) | Switch to `getTraderSessionDb()` ([`app/api/trader/messages/cursor/route.ts`](app/api/trader/messages/cursor/route.ts)) | Code review + tsc |
| F3 | High (local) | Arabic storefront `/` 308 self-loop in `next dev` (rewrite `/ar` then strip `/ar`→`/`) | Locale rewrite marker `x-ro-locale-rewrite` skips strip ([`middleware.ts`](middleware.ts)) | Local `/` and `/catalog` → 200 AR HTML |
| F4 | Medium (tooling) | `smoke:prod` expected `/admin/login` 200 (wrong after stealth) | Expect **404** ([`scripts/smoke-prod.mjs`](scripts/smoke-prod.mjs)) | `smoke:prod` PASS |
| F5 | Low (tooling) | Session invalidation test expected `/admin/login` | Expect `adminLoginPath()` ([`scripts/session-invalidation-checks.ts`](scripts/session-invalidation-checks.ts)) | 11/11 PASS |
| F6 | Low (tooling) | Brokerage media cleanup FK leftovers | `deleteMany` requests by traderIds ([`scripts/brokerage-media-security-checks.ts`](scripts/brokerage-media-security-checks.ts)) | 12/12 PASS |
| F7 | Low (tooling) | axe `?lang=` caused redirect loops | Path-based locale only ([`scripts/d1-axe-full.mjs`](scripts/d1-axe-full.mjs)) | 40 scans PASS |

### Owner action required (prod)

1. **Deploy** the customer-notes 401 fix (and preferred: middleware + cursor hardening).
2. **Rotate `ADMIN_LOGIN_KEY`** after deploy — the previous key was exposed via prod `Location` during this audit’s unauth probe. Update VPS env + restart; do not reuse the leaked value.

---

## Phase 3 — Domain state matrices

| Lane | Result | Notes |
|------|--------|-------|
| Retail | PASS | fulfillment + order-page + identity + week3 retail |
| Deals | PASS | deals-flow + week3 deal gates |
| Wholesale | PASS | phases + wholesale-security + week3 |
| Brokerage | PASS | brokerage-flow + media security |
| Shipping | PASS | engine/db/rates/shipments; prod quote `damascus` returns methods; `DE` inquiry path OK; PDP `productId` wired in code (`e7a4042` + estimator) |

---

## Phase 4 — Portals (admin / trader / customer)

| Surface | Result | Notes |
|---------|--------|-------|
| Admin ops surfaces | PASS (gated) | Unauth `/admin/*` → 404 stealth; domain suites cover transitions |
| Support console / plan | PASS (code) | How-tos + errors desk + export route in working tree; unauth → 404 |
| Trader portal | PASS | login 200; trader-ops + session invalidation |
| Storefront customer | PASS | AR/EN 200 local + prod; legal pages 200; axe public PASS |

---

## Phase 5 — Production smoke (no WA send)

| Check | Result | Notes |
|-------|--------|-------|
| `smoke:prod -- https://rareoud.com` | PASS | health, home, catalog, admin 404, headers, HTTPS redirect |
| Storefront / legal / sample PDP | PASS | `/`, `/en`, `/catalog`, privacy/terms/cookies, shipping-test PDP |
| Shipping quote APIs | PASS | `damascus` methods; `DE` inquiry |
| Unauth admin APIs | PASS | 401 (except **customer-notes still 303 leak on prod** until deploy — F1) |
| `/api/admin/errors-export` | N/A on prod | New route in working tree only (404 until deploy) |
| WA heartbeat observe-only | PASS | **no send** |
| Authenticated read nav | SKIP | No owner test credentials this round |

---

## Phase 6 — Closure

| Gate | Result |
|------|--------|
| Critical open (local) | **0** |
| High open (local) | **0** (F1 fixed locally; **prod deploy + key rotate pending**) |
| Medium open / scheduled | **0** local; prod F1 residual until deploy |
| Final green-bar re-run | PASS | tsc + f5-security + staff + whatsapp-outbound-safety |
| Verdict | **LOCAL GREEN** · **PROD CONDITIONAL** until F1 deploy + `ADMIN_LOGIN_KEY` rotation |

### WONTFIX / scheduled (owner-ratified only)

| Item | Owner OK | Notes |
|------|----------|-------|
| Authenticated prod portal click-through | Scheduled | Needs owner-provided admin/trader test accounts; not blocking local green |
| WA worker `ERROR`/stale on heartbeat | Observe | Out of round — no connect/send flips without separate written OK |
| npm audit transitive (prisma/baileys/next) | Prior gate | Documented in PRELAUNCH-GATE; not reopened as Critical |

---

## Explicit confirmations

- [x] No real WhatsApp message was sent during this audit round.
- [x] No production data was deleted.
- [x] No destructive migration was applied.
- [x] Prod WhatsApp connect/outbound env was not changed from this round.
