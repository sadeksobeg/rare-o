# Digital Flagship Transform — Delivery

## Files (primary)
- `docs/storefront/FLAGSHIP-ASSET-MANIFEST.md`
- `docs/storefront/shots/flagship-*.png` — browser QA
- `components/storefront/flagship/*` (scenes 01–09, utility strip, scroll story, assets)
- `app/(storefront)/page.tsx` — flagship scene stack
- `components/storefront/header.tsx` — lighter nav, `#house` story anchor
- `components/brand/hero-lcp-preload.tsx` — hero photo + logo-mark preload
- `lib/offers/service.ts` — hide fixture/test offers on public list/detail
- Route polish: catalog / offers / shipping / contact page heads

## QA shots captured
- Presence AR 1440 / EN 1440 / AR 390
- Anatomy AR 1440 (verified oud plate)
- Catalog AR 1440 (overline + filters intact)

## Locked
- `LogoSceneMount` / `logo-scene.tsx` / `/brand/logo-mark.svg` — unchanged
- Design tokens / D4 fonts / RTL-first
- No new motion libraries (Lenis + GSAP only)
- No Prisma migrations, payment, WhatsApp QR, admin/trader redesign

## Remaining constraints
- Many files under `/brand/instruments/*` are mislabeled non-oud stock — excluded in manifest; flagship uses verified hero/editorial plates only
- True macro strings/neck still a shoot gap (closeup + resonance used)
- Authentic RO atelier documentary set still a future shoot gap
- Lite mode: reduced-motion / Save-Data skips Lenis + scene scrub
