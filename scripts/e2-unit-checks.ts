/**
 * Closure E2 — lightweight unit-style checks (no test framework).
 * Run: npm run test:e2-unit
 */
import { omitOudAnatomy } from "../lib/catalog/oud-anatomy";
import { transliterateArabic } from "../lib/catalog/slug";
import { translationIsUsable } from "../lib/i18n/suggest-en";
import {
  collectOudSpecItems,
  oudSpecsFromFormData,
  parseOudSpecs,
} from "../lib/catalog/oud-specs";
import { consumeRateLimit } from "../lib/auth/public-rate-limit";
import { assertNoCatalogDealConflict, isConflictStatus } from "../lib/deals/conflict";
import { formatCurrency, formatNumber } from "../lib/i18n/format";
import {
  isWeakDevice,
  resolveMotionTier,
  surfaceFromPathname,
} from "../components/motion/resolve-tier";

let passed = 0;
let failed = 0;

function assert(cond: boolean, msg: string) {
  if (!cond) {
    failed += 1;
    console.error(`FAIL: ${msg}`);
    return;
  }
  passed += 1;
  console.log(`PASS: ${msg}`);
}

async function main() {
  const a = consumeRateLimit({
    scope: "e2-unit",
    identity: "127.0.0.1|test",
    max: 3,
    windowMs: 60_000,
  });
  assert(a.allowed, "rate limit first request allowed");
  consumeRateLimit({
    scope: "e2-unit",
    identity: "127.0.0.1|test",
    max: 3,
    windowMs: 60_000,
  });
  consumeRateLimit({
    scope: "e2-unit",
    identity: "127.0.0.1|test",
    max: 3,
    windowMs: 60_000,
  });
  const blocked = consumeRateLimit({
    scope: "e2-unit",
    identity: "127.0.0.1|test",
    max: 3,
    windowMs: 60_000,
  });
  assert(!blocked.allowed && (blocked.retryAfterSec ?? 0) > 0, "rate limit blocks 4th");

  await assertNoCatalogDealConflict({
    productId: "noop-product",
    excludeDealId: "x",
  });
  assert(true, "catalog conflict assert is no-op (does not throw)");

  assert(isConflictStatus("negotiating"), "negotiating is conflict status");
  assert(!isConflictStatus("closed"), "closed is not conflict status");

  assert(formatNumber(1234.5, "en").includes("1"), "formatNumber en");
  assert(
    formatCurrency(100, "USD", "en", "On request") !== "On request",
    "formatCurrency USD"
  );
  assert(
    formatCurrency(21832, "USD", "ar", "عند الطلب").includes("21,832") &&
      !formatCurrency(21832, "USD", "ar", "عند الطلب").includes(".00") &&
      formatCurrency(21832, "USD", "ar", "عند الطلب").includes("US$") &&
      !formatCurrency(21832, "USD", "ar", "عند الطلب").includes("$US") &&
      !formatCurrency(21832, "USD", "ar", "عند الطلب").includes("USD$") &&
      formatCurrency(4.5, "USD", "ar", "عند الطلب").includes("4.50") &&
      !formatCurrency(4, "USD", "en", "On request").includes(".00"),
    "formatCurrency stable US$ order"
  );
  assert(
    formatCurrency(100, "TEST", "en", "On request") === "On request",
    "formatCurrency hides TEST code"
  );

  assert(parseOudSpecs(null) === null, "parseOudSpecs null");
  assert(parseOudSpecs({ wood: { face: { ar: "", en: "" } } }) === null, "parseOudSpecs empty");
  const filled = parseOudSpecs({
    wood: { face: { ar: "شوح", en: "spruce" } },
    measures: { faceWidthMm: 360 },
    standardNeck: true,
  });
  assert(filled?.wood?.face?.en === "spruce", "parseOudSpecs keeps wood");
  assert(filled?.measures?.faceWidthMm === 360, "parseOudSpecs keeps measure");
  const items = collectOudSpecItems(filled, "ar", "مم", "نعم", "لا");
  assert(items.some((i) => i.key === "face" && i.value === "شوح"), "collectOudSpecItems AR wood");
  const fd = new FormData();
  fd.set("oudWoodBackAr", "جوز");
  fd.set("oudFaceWidthMm", "350");
  const fromForm = oudSpecsFromFormData(fd);
  assert(fromForm?.wood?.back?.ar === "جوز", "oudSpecsFromFormData wood");
  assert(fromForm?.measures?.faceWidthMm === 350, "oudSpecsFromFormData measure");
  const oudCat = { slug: "oud-vip", nameAr: "عود توقيع", nameEn: "VIP oud" };
  const accessoryCat = { slug: "accessories", nameAr: "إكسسوارات", nameEn: "Accessories" };
  const rishaCat = { slug: "risha", nameAr: "ريشة", nameEn: "Risha" };
  const rashaCat = { slug: "custom-pick", nameAr: "رشة جلد", nameEn: "Leather pick" };
  assert(!omitOudAnatomy({ showOudAnatomy: null, category: oudCat, shippingClass: "oud" }), "oud keeps anatomy");
  assert(omitOudAnatomy({ showOudAnatomy: null, category: accessoryCat, shippingClass: "oud" }), "accessory category hides anatomy");
  assert(omitOudAnatomy({ showOudAnatomy: null, category: rishaCat, shippingClass: "other" }), "risha hides anatomy");
  assert(omitOudAnatomy({ showOudAnatomy: null, category: rashaCat, shippingClass: "other" }), "رشة hides anatomy");
  assert(!omitOudAnatomy({ showOudAnatomy: null, category: oudCat, shippingClass: "accessory" }), "oud category is not hidden by accessory shipping");
  assert(omitOudAnatomy({ showOudAnatomy: false, category: oudCat, shippingClass: "oud" }), "admin can hide anatomy on any piece");
  assert(!omitOudAnatomy({ showOudAnatomy: true, category: accessoryCat, shippingClass: "accessory" }), "admin can keep anatomy");
  const arabicSentence = "قطعة مصنوعة في الورشة من خشب الجوز للمقتني";
  assert(translationIsUsable("عود", "oud"), "short translation is kept");
  assert(
    !translationIsUsable("نص", "MYMEMORY WARNING: YOU USED ALL AVAILABLE FREE TRANSLATIONS"),
    "quota warning is rejected"
  );
  assert(
    !translationIsUsable(arabicSentence, transliterateArabic(arabicSentence).replace(/-/g, " ")),
    "letter-by-letter romanization is rejected"
  );
  assert(
    translationIsUsable(
      arabicSentence,
      "A piece made in the workshop from walnut wood for the collector."
    ),
    "real sentence translation is kept"
  );

  assert(surfaceFromPathname("/catalog") === "storefront", "surface storefront");
  assert(surfaceFromPathname("/admin/deals") === "admin", "surface admin");
  assert(surfaceFromPathname("/trader/offers") === "trader", "surface trader");
  assert(
    resolveMotionTier({
      reducedMotion: false,
      saveData: false,
      deviceMemory: 8,
      hardwareConcurrency: 8,
      surface: "storefront",
    }) === "A",
    "tier A storefront"
  );
  assert(
    resolveMotionTier({
      reducedMotion: false,
      saveData: false,
      deviceMemory: 8,
      hardwareConcurrency: 8,
      surface: "trader",
    }) === "B",
    "tier B trader"
  );
  assert(
    resolveMotionTier({
      reducedMotion: false,
      saveData: false,
      deviceMemory: 8,
      hardwareConcurrency: 8,
      surface: "admin",
    }) === "C",
    "tier C admin"
  );
  assert(
    resolveMotionTier({
      reducedMotion: true,
      saveData: false,
      deviceMemory: 8,
      hardwareConcurrency: 8,
      surface: "storefront",
    }) === "Lite",
    "tier Lite reduced motion"
  );
  assert(
    resolveMotionTier({
      reducedMotion: false,
      saveData: true,
      deviceMemory: 8,
      hardwareConcurrency: 8,
      surface: "admin",
    }) === "Lite",
    "tier Lite save-data"
  );
  assert(isWeakDevice({ deviceMemory: 4, hardwareConcurrency: 8 }) === true, "weak 4GB");
  assert(isWeakDevice({ deviceMemory: 8, hardwareConcurrency: 4 }) === true, "weak 4 cores");
  assert(
    resolveMotionTier({
      reducedMotion: false,
      saveData: false,
      deviceMemory: 4,
      hardwareConcurrency: 16,
      surface: "storefront",
    }) === "Lite",
    "tier Lite weak device"
  );

  const { offerSlugCandidate } = await import("../lib/offers/slug");
  const { offerVisibleOn, parseOfferGallery } = await import("../lib/offers/gallery");
  const { imageLooksCutout } = await import("../lib/offers/cutout");
  const sharp = (await import("sharp")).default;

  const fromAr = offerSlugCandidate("عرض شتوي", "");
  assert(/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(fromAr) && fromAr !== "offer", "offer slug from Arabic title");
  assert(offerSlugCandidate("", "Winter Oud") === "winter-oud", "offer slug from English title");
  assert(offerSlugCandidate("", "") === "offer", "offer slug fallback");
  assert(offerVisibleOn("trader", "trader") === true, "trader offer visible to traders");
  assert(offerVisibleOn("trader", "public") === false, "trader offer hidden from customers");
  assert(offerVisibleOn("both", "public") === true, "shared offer visible to customers");
  assert(offerVisibleOn("public", "trader") === false, "customer offer hidden from traders");
  assert(
    parseOfferGallery([
      { path: "/uploads/offers/a.webp", plate: true },
      { path: "https://evil.example/a.webp", plate: true },
      { path: "/uploads/offers/b.webp", plate: false },
    ]).length === 2,
    "gallery keeps upload paths only"
  );

  const clear = await sharp({
    create: { width: 16, height: 16, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
  })
    .png()
    .toBuffer();
  const solid = await sharp({
    create: { width: 16, height: 16, channels: 3, background: { r: 180, g: 40, b: 40 } },
  })
    .png()
    .toBuffer();
  const { checkAllocation, houseTotal, offerChannel, retailAlert, salePool } = await import("../lib/inventory/allocation");
  const { clampHoldHours } = await import("../lib/inventory/hold");
  assert(checkAllocation({ tracked: true, retail: 10, offer: 70, held: 20, threshold: 3 }) === null, "split 10/70/20 is valid");
  assert(houseTotal({ tracked: true, retail: 10, offer: 70, held: 20 }) === 100, "house total is the three piles");
  assert(salePool("retail") === "retail" && salePool("wholesale") === "offer", "wholesale sells the offer pile");
  assert(offerChannel("public") === "retail" && offerChannel("trader") === "wholesale" && offerChannel("both") === "both", "offer audience chooses the pile");
  assert(clampHoldHours(24) === 24 && clampHoldHours(0) === 0 && clampHoldHours(-1) === null && clampHoldHours(721) === null, "hold hours stay inside a month");
  assert(checkAllocation({ tracked: false, retail: 0, offer: 5, held: 0, threshold: 3 }) === "UNTRACKED_SPLIT", "untracked cannot keep a pile");
  assert(checkAllocation({ tracked: true, retail: 1.5, offer: 0, held: 0, threshold: 3 }) === "NOT_INTEGER", "fractions are refused");
  assert(retailAlert(2, 3) === "low", "retail near the warning");
  assert(retailAlert(0, 3) === "out", "retail empty");
  assert(retailAlert(null, 3) === "untracked", "null retail is untracked");
  assert(await imageLooksCutout(clear), "transparent picture is a cut-out");
  assert(!(await imageLooksCutout(solid)), "opaque picture stays a photograph");

  console.log(`\ne2-unit-checks: ${passed} passed, ${failed} failed`);
  process.exit(failed > 0 ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
