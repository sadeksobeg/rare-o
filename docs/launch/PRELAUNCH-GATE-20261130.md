# Pre-launch gate — 2026-11-30

**Live SHA:** `ddc8d96cbe4c72b1f6f0ee2bc2c29ff7b7f6563d` (`build.sha` = `ddc8d96`)  
**Site:** https://rareoud.com  
**Plan default was WA off;** owner ratified live outbound for production launch (2026-11-30).  
**Worker (unchanged during audit):** `e30ed455…` started `2026-11-15T15:22:42Z`

---

## Verdict: **GO** (owner-ratified)

**C-WA-1 closed by owner:** WhatsApp outbound **on** + session **connected** is the standing production state for launch — not a defect. Evidence at freeze: `.env.production` `WHATSAPP_OUTBOUND_ENABLED=true`, `CONNECT_ON_START=false`; `/api/wa-heartbeat` `outboundEnabled:true` / `CONNECTED`.

Critical automated security/ownership/shipping gates that ran **PASS**. Residual Medium/debt items (PDP shipping estimator without `productId`, i18n ratchet, dep bumps, axe re-run) are **post-announce**, not blockers.

| Ratification | Status |
|--------------|--------|
| Owner WA outbound intentional for launch | **Yes** — صادق / TENEGTA, chat 2026-11-30 («نعم انا شغلت الواتس وهذا الثابت الان لاننا سننتج») |
| Owner sign-off for public announcement | _________________ Date: _______ |

---

## Phase 0 — Freeze

| Check | Result |
|-------|--------|
| `DEPLOY_SHA.txt` vs `/api/health` | PASS — both `ddc8d96…` |
| `/api/ready` on VPS | PASS — `ready:true` (db, authSecret, databaseUrl) |
| Disk | PASS — 56% |
| WA env (VPS `.env.production` only) | OUTBOUND=`true`, CONNECT=`false` — **owner-ratified standing state** |
| Local `.env` not used as source of truth | PASS (explicit VPS read) |

---

## Phase 1 — Automated green bar

| Suite | Exit | Notes |
|-------|------|-------|
| `tsc --noEmit` | 0 | PASS |
| `next lint` | 0 | Warnings only (unused vars, img) |
| `check:ar-enums` | 0 | PASS |
| `check:i18n` | 1 | Keys match 1788; **ternary ratchet** 207 > baseline 53 — known debt, not Go-blocker alone |
| `test:security-storage` | 0 | PASS |
| `test:f3-2fa` | 0 | PASS |
| `test:f3-upload` | 0 | PASS |
| `test:f5-security` | 0 | PASS (after local migrate) |
| `test:wholesale-security` | 0 | PASS (after migrate `20261128180000_product_model_mark`) |
| `test:week3` | 0 | PASS |
| `test:deals-flow` | 0 | PASS |
| `test:wholesale-phases` | 0 | PASS |
| `test:brokerage-flow` | 0 | PASS |
| `test:stock` | 0 | PASS |
| `test:shipping-engine` | 0 | PASS |
| `test:shipping-rates` | 0 | PASS |
| `test:retail-fulfillment` | 0 | PASS |
| `test:trader-ops` | 0 | PASS |
| `test:staff` | 0 | PASS |
| `test:oud-geometry` | 0 | PASS |
| `test:whatsapp-outbound-safety` | 0 | PASS (code paths) |
| `test:session-invalidation` | — | SKIPPED — needs local HTTP server; host OOM / no `.next` build |
| `test:brokerage-media-security` | partial | File save PASS; HTTP portion needs localhost:3000 |
| `test:d1-axe` | — | SKIPPED — localhost down / memory pressure |
| `security:audit` (all) | 1 | High via lighthouse/puppeteer (dev) + others |
| `npm audit --omit=dev` | 1 | See Phase 2.6 |

Local note: applied missing migration `product_model_mark` on localhost:5440 before DB suites.

---

## Phase 2 — Advanced security

### 2.1–2.3 Sessions / API (live)

| Check | Result |
|-------|--------|
| `/admin/login` | **404** (stealth) PASS |
| `/trader/login` | 200 PASS |
| Unauth `GET /api/admin/audit-export` | **401** |
| Unauth `GET /api/admin/command-search` | **401** |
| Unauth `POST /api/admin/presence` | **401** |
| Unauth `POST /api/admin/suggest-en` | **401** |
| Security headers (home) | HSTS, CSP (nonce+strict-dynamic), XFO DENY, nosniff, Referrer-Policy, Permissions-Policy — PASS |
| `/.well-known/security.txt` | 200 PASS |
| Cookies | Admin/trader separation + Lax documented; rate-limit in-memory (single-node) — accepted |

### 2.5 Shipping / payments

| Check | Result |
|-------|--------|
| No e-payment on PDP copy | PASS (“No online payment — finishes on WhatsApp”) |
| API quote accessory ×3 → Damascus | PASS — `accessory:domestic` **USD 1** |
| API quote accessory ×3 → DE | PASS — `methods:[]`, `inquiryReason:RESTRICTED_CLASS` |
| PDP estimator without `cartItems` | **MEDIUM** — shows generic “custom quote” for Syria; does not pass `productId` ([`shipping-estimator.tsx`](../components/storefront/shipping/shipping-estimator.tsx) → `ShippingCostSelector` without `cartItems`). Request-form path **does** pass ids. API rules correct. |

### 2.6 Dependencies (`npm audit --omit=dev`)

| Package | Severity | Path | Gate note |
|---------|----------|------|-----------|
| `effect` (via `prisma` CLI `@prisma/config`) | high | ReDoS in TemplateLiteral | Build/CLI — document; force-downgrade risky |
| `follow-redirects` | high | `@whiskeysockets/baileys` → `axios` | **Runtime worker** — schedule bump when Baileys allows |
| `next` `15.5.28` | moderate | Advisories for ≤15.5.28 | Patch when Next releases >15.5.28 |

Not treated as Critical stop if owner accepts documented risk for announce day; schedule bumps post-Go.

### 2.7 Security Review subagent

[Security Review](4b7d94af-0ab5-48ce-84cd-295341956ad8): **no medium+** in the **partial branch diff** (~50 files). ~94% of tree omitted — not full-codebase clearance. Hardening tips: promo upload magic-bytes parity; constrain promo `imagePath`.

---

## Phase 3 — Production smoke

| Flow | Result |
|------|--------|
| Accessory product EN/AR | PASS — https://rareoud.com/en/product/oud-pick-shipping-test · AR title «ريشة عود — تجربة شحن» |
| Sale UI | PASS — 25 vs 35 USD, −29% |
| Catalog accessories crumb | PASS |
| Shipping API domestic/intl | PASS (above) |
| Privacy / cookies / terms | PASS — 200 |
| Trader login shell | PASS — AR login form + rate-limit copy |
| Admin login stealth | PASS — 404 |
| Full deals/wholesale/brokerage click-through with live accounts | **Not executed** (no test credentials in session) — covered by automated suites |
| Real-device Safari/iPhone | **Deferred** (documented UAT gap) |

---

## Phase 4 — Ops

| Check | Result |
|-------|--------|
| Daily backups | PASS — `daily-2026-11-27` … `daily-2026-11-29` under `/var/lib/rareoud/backups` |
| Pre-release dumps | Present (incl. `20261129-103145`) |
| Rollback images | `pre-release-20261129-103145`, `…102312` |
| Worker untouched | PASS — same Id/StartedAt as freeze |
| Web logs PII grep (password/secret/Bearer) | No hits in last 100 lines |
| GO-LIVE-CHECKLIST.md | Reviewed; WA + UAT + SVG logo still open items |

---

## Residual / post-announce backlog

1. ~~C-WA-1~~ closed — live outbound ratified for production.  
2. ~~PDP shipping estimator~~ fixed in working tree — `productId`+qty → `cartItems` (needs deploy).  
3. Raise i18n ternary ratchet baseline or pay down 207 ternaries.  
4. Patch `next` when >15.5.28 available; Baileys/`follow-redirects` when safe.  
5. Re-run `test:d1-axe` + session HTTP suites with healthy local/prod Playwright target.  
6. Live UAT: admin 2FA login, trader IDOR with two accounts, Safari.  
7. ~~Promo magic-byte + imagePath under `/uploads/promos/`~~ fixed in working tree (needs deploy).  
8. Phase 10 / `master` merge — separate written approval.

---

## Commands / evidence paths

- Green bar logs: `D:\tmp\prelaunch-greenbar.log`, `D:\tmp\prelaunch-greenbar-b.log`  
- Quotes: `D:\tmp\quote-dom-out.json`, `D:\tmp\quote-intl-out.json`  
- Security Review agent: `4b7d94af-0ab5-48ce-84cd-295341956ad8`
