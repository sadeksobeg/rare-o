# Coupons lab + New Year 2027 — integration guide for Cursor

> **ملخص بالعربية:** هذا الدليل يشرح لـ Cursor ما بُني في الفرع `feat/coupons-lab` (PR #57)، وكيف يعمل الإخفاء، وكيف يُدمج في الموقع الحقيقي على مراحل آمنة، دون أي أثر على بيانات العميل الحالية. اتبع المراحل بالترتيب، ولا تتخطَّ نقاط التوقف.

- **Branch:** `feat/coupons-lab`
- **PR:** https://github.com/sadeksobeg/rare-o/pull/57 (base `main`)
- **Status:** functional end to end, hidden, **not deployed**.

**Non-negotiables (project CLAUDE.md):**
- No destructive migration. No data deletion.
- WhatsApp flags untouched.
- No electronic payment.
- Retail, deals and wholesale stay separate.
- Hex colours only in `styles/tokens.css`; `lib/coupons/palette.ts` is a documented mirror used for SVG and PNG export.
- Do not commit `docs/marketing/`, `marketing/` or `scripts/marketing-*`. They are untracked WIP from another session.

---

## 1. What exists

### Data (additive only)
Migration `prisma/migrations/20261210120000_coupons_lab/migration.sql`:

| Model | Purpose |
|---|---|
| `CouponCampaign` | Rules: `type` percent/fixed/free_shipping, `value`, `maxDiscount`, `minSubtotal`, `scope` + `scopeIds`, `excludeSale`, `eligibility` (everyone/listed), `usageLimit`, `perPhoneLimit`, window, design (`template`, `theme`, headlines), `listed`, `status` + approval fields. |
| `CouponCode` | Codes: one shared code, or many unique codes per campaign. |
| `CouponAssignment` | Phone → campaign/code. `phoneKey` = last 9 digits, the same key as the CRM. |
| `CouponRedemption` | One use. `held` → `confirmed`, or `released`; linked to `retailRequestId`. |
| `CouponEvent` | Audit trail: created, submitted, approved, assigned, redeemed… with the actor. |
| `CouponSettings` | Singleton `id='house'`, `launched=false` (seeded by the migration). |
| `DropCampaign` / `DropPrize` / `DropClaim` | Chest nights, weighted prizes with stock, one claim per `(dropId, phoneKey)` (unique). |

`RetailRequest` gains four nullable or defaulted columns: `couponCode`, `couponCampaignId`, `discountAmount`, `couponFreeShipping`.

The SQL was stripped of unrelated drift. **Run `prisma migrate deploy` only. Never `migrate dev` against production.**

### Logic
- `lib/coupons/phone.ts` — `phoneKey`, `maskPhone`, `parsePhoneList` (splits on newline , ; ، ؛).
- `lib/coupons/engine.ts` — pure rules. `evaluate()` returns ordered refusal codes; also `allocate`, `randomCode`.
- `lib/coupons/service.ts`:
  - `quoteCoupon`.
  - `reserveCoupon`, which is atomic via `pg_advisory_xact_lock` through `$executeRaw`.
  - `attachReservation`, `releaseRedemption`, `confirmRedemption`.
  - Campaign CRUD, `transitionCampaign`, `generateCodes`, `assignPhones`, `revokeAssignment`, `walletForPhone`.
- `lib/coupons/drops.ts` — `listDrops` (with odds and remaining stock), `pickPrize`, and `claimChest`. `claimChest` is idempotent per phone and drop: a race on the unique key returns the same prize.
- `lib/coupons/copy.ts` — Arabic and English refusal messages and money formatting.
- `lib/coupons/lab.ts` — the gate (§2).

### Retail request wiring (already in place)
- `app/actions.ts` → `createRetailRequestAction` reads `couponCode`, **but strips it unless `isCouponsLaunched() || hasLabAccess()`**.
- `lib/retail-request/service.ts` → `createRetailRequestFromCart`:
  - After the shipping quote and stock reservation it calls `reserveCoupon`. A refusal throws `COUPON_<CODE>`, which `lib/retail-request/error-copy.ts` maps to copy.
  - It stores the four columns on the request.
  - It adds `coupon` to `HandoffPayload`, so the WhatsApp text shows the code and the "total after discount".
  - Every failure path after the reservation calls `releaseRedemption`.
- On cancel, `transitionRetailRequestStatus` releases the redemption. On completion it confirms it.
- `lib/inventory/hold.ts` → `releaseExpiredHolds` releases the coupon of an expired hold.
- `components/storefront/coupon-field.tsx` gives a live quote via `quoteCouponAction` in `app/lab/actions.ts`. It renders only when `RequestPage` passes `couponLab`, which happens when `hasLabAccess()`.

### Screens
**Support only:** `app/admin/(protected)/lab/coupons/**`. The layout calls `requireLabSupportPage()`.

| Route | Screen |
|---|---|
| `/admin/lab/coupons` | Centre: KPIs, campaigns, preview link, "seed New Year" button |
| `/admin/lab/coupons/new` | New campaign with live preview |
| `/admin/lab/coupons/[id]` | Detail: transitions, phone assignment (list or unique codes), codes, redemptions, audit timeline, edit |
| `/admin/lab/coupons/[id]/studio` | Export studio: 5 templates × 3 themes, PNG/SVG posters (square, story, banner), print sheets |
| `/admin/lab/coupons/drops` | Nights, prizes, odds, and "rehearse now for 1 hour" |

**Customer pages:** `app/lab/**`. Each calls `requireLabAccess()`, which returns `notFound()` without a pass.

| Route | Page |
|---|---|
| `/lab/newyear` | The season page, AR and EN (`?lang=en`) |
| `/lab/c/[code]` | Single coupon page (the QR target) |
| `/lab/wallet` | The phone's gifts. Needs the signed `?w=` link or the `ro_lab_wallet` cookie (path `/lab`, 30 days). |
| `/lab/offers` | Listed public coupons |
| `/lab/enter?t=` | Exchanges a preview token for the `ro_lab` cookie, then redirects (303) to `/lab/newyear` |

Components:
- `components/coupons/coupon-art.tsx` — SVG templates.
- `components/coupons/export.ts` — PNG and SVG export with embedded fonts.
- `components/coupons/newyear/*`:
  - `oud-strings.tsx` — playable strings, using the existing `components/storefront/story/oud-sound.ts` samples.
  - `treasure-chest.tsx` — the three themed chests.
  - `chest-stage.tsx` — phases and the "price after your gift" row.
  - `halo.tsx`, `sky.tsx`, `countdown.tsx`.
- Styles are scoped in `styles/coupons-lab.css` (`[data-lab="coupons"]`) and `styles/newyear-lab.css` (`[data-lab="newyear"]`).
- Images live in `public/brand/lab/`. The oud cut-out and the folio crops are derived from `public/brand/folio`.

---

## 2. The hidden gate

`lib/coupons/lab.ts`:
- `hasLabAccess()` is true when either:
  - the current admin session has role `support`, or
  - the `ro_lab` cookie verifies. It is an HMAC over `adminId` + expiry with `AUTH_SECRET`, valid 7 days, and the issuer must still be an active support admin.
- `requireLabAccess()` returns 404 otherwise. `requireLabSupportPage()` and `requireLabSupportAction()` are support only.
- `isCouponsLaunched()` reads `CouponSettings.launched`.

Nobody else can reach any of this: owner, other admins, customers. No new role was added; **`support` owns the feature**, which was the owner's decision.

---

## 3. Phased integration — follow in order

### Phase A — deploy hidden (no visible change)
1. **Back up the production DB first**, and confirm a restore works.
2. Merge PR #57 into `main` (owner approval required) and deploy as usual.
3. Run `npx prisma migrate deploy`. Only `20261210120000_coupons_lab` should apply.
4. Verify:
   - `select launched from "CouponSettings" where id='house'` returns `false`.
   - `/lab/newyear`, `/admin/lab/coupons` and `/lab/enter?t=x` all return 404 anonymously.
   - A normal retail request from `/request` behaves exactly as before: no coupon field, same WhatsApp text.
5. Log into production as support → `/admin/lab/coupons` → press **"جهّز موسم رأس السنة"** (the seed is idempotent).
6. **⛔ Stop.** Send the owner a preview link.

### Phase B — owner review
- The owner opens the preview link, tries a chest and a request with a coupon, and decides prizes, odds, stock and dates. Support edits them in `/admin/lab/coupons/drops`.
- The prize campaigns are seeded as approved inside the lab; NEWYEAR27 too. Re-check values after any edit.

### Phase C — launch (only after explicit written owner approval)
Make these changes in a new PR:
1. **Launch switch with audit.**
   - Add a support-only toggle in the centre that sets `CouponSettings.launched` and writes a `CouponEvent` with the actor. **None exists yet.**
   - Optionally add a "visible from" timestamp.
2. **Public routes.**
   - Move or alias the customer pages into the storefront: for example `app/(storefront)/[lang]/newyear`, `/[lang]/c/[code]`, `/[lang]/wallet`, `/[lang]/offers`.
   - Gate them with `isCouponsLaunched() || hasLabAccess()` instead of `requireLabAccess()`.
   - Update hard-coded links:
     - `/lab/wallet` and `/lab/c/` in `chest-stage.tsx`.
     - The QR base `${origin}/lab/c/CODE` in `artFromCampaign`.
     - The wallet cookie path `/lab` in `app/lab/actions.ts`.
     - The redirect target in `app/lab/enter/route.ts`.
   - Keep `/lab/*` as support preview, or redirect it.
3. **Request form.**
   - In `app/(storefront)/[lang]/request/page.tsx`, pass `couponLab={launched || labAccess}`.
   - The server check in `app/actions.ts` already accepts `isCouponsLaunched()`.
4. **Admin placement.**
   - Move `/admin/lab/coupons` to `/admin/coupons` and add it to the AdminShell sidebar for `support`. Ask the owner whether the owner role should see it too.
   - Keep `requireLabSupportPage`-style checks, or widen them deliberately.
5. **SEO.**
   - Remove `robots: noindex` only on the public season page.
   - Add it to the sitemap and set OG images. The studio can export a 1600×730 banner.
6. **Entry points.** Add a home banner or announcement linking to the season page (owner to choose), and the `NEWYEAR27` ticket in the offers area.
7. **Images.**
   - `public/brand/instruments/ATTRIBUTION.txt` says some storefront photos are temporary.
   - Confirm rights for `public/brand/lab/*`, which comes from `public/brand/folio` and `plates`, or swap in the client's own photos.
   - The oud cut-out is generated from `folio/sadr-full.jpg`. Re-cut it with the same script approach if replaced: flood-fill the dark background to alpha, then keep the largest run per row under the bowl.

### Phase D — after the season
- Archive the campaigns from the centre; they stay for reporting.
- Set `launched` back, or leave the system on for future campaigns.

---

## 4. Tests and checks

```powershell
npx tsc --noEmit -p .
npx next lint
npm run test:coupons            # 52 checks: engine, phone keys, atomic reserve, drops, full request path
npm run test:stock
npm run test:week3
npm run test:wholesale-security
npm run test:security-storage
```

Run them all after any change to `lib/retail-request/*`, `lib/inventory/hold.ts` or `app/actions.ts`.

Also run `next build` before deploying. It was not run locally because the dev server was in use. `tsc` and lint are clean.

Manual QA used the built-in browser:
- Gates.
- Chest opening on desktop and mobile, AR and EN.
- A real request with a chest code: −$18 on $180, held, shown in WhatsApp text.
- Cancel releases it.

---

## 5. Known limits / follow-ups

- **No launch toggle UI yet** (Phase C.1).
- Rate limits (`consumeRateLimit`) are in-process memory. That is fine on the single VPS; use shared storage if the app is ever scaled out.
- The wallet is per device: a cookie or the signed link. Support can send a wallet link on WhatsApp manually. Nothing is sent automatically; WhatsApp outbound flags are untouched.
- No analytics events yet: chest opens, reveal, click-through. Add them if the owner wants campaign numbers.
- The New Year page reads the four ouds with the highest price in categories `oud-*`. Adjust in `app/lab/newyear/page.tsx` if the owner wants specific pieces.
- The local DB has rehearsal data. Production starts clean from the seed button.
- Sound: `public/audio/oud/*.mp3` (Freesound CC0, credited in `docs/storefront/STORY-CREDITS.md`). It plays only after the visitor turns it on. `prefers-reduced-motion` is respected throughout.

## 6. Commits on the branch
- `35c6124` — core: study, additive schema, rules engine, chests.
- `70120c8`, `4021807`, `093def0`, `da40a30`, `08781b9` — the items below, in order.
- Coupon art and export.
- Hidden support centre.
- New Year page.
- Request wiring (coupon held on create, released on cancel or expiry, confirmed on completion).
- New Year redesign around the oud, then brand chests, the value row, the prize table and the halo.
