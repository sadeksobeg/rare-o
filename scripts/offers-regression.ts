/**
 * Offers — schedule, expiry, publish guards, templates.
 * Uses the local database from .env. Creates its own offers (slug prefix
 * "zz-offreg-") and removes only those rows at the end.
 *
 * Run: npm run test:offers
 */
import { PrismaClient } from "@prisma/client";
import {
  createPublicCuratedOffer,
  getPublishedPublicOfferBySlug,
  listPublishedPublicOffers,
  listPublishedTraderOffers,
  setPublicOfferStatus,
  updatePublicCuratedOffer,
} from "../lib/offers/service";
import { offerCardData } from "../lib/offers/present";
import {
  OFFER_TEMPLATES,
  OFFER_TEMPLATE_INFO,
  offerTemplateIsWide,
  offerTemplateOf,
} from "../lib/offers/templates";
import {
  offerLiveState,
  parseOfferHighlights,
  parseOfferMoment,
  timeLeft,
} from "../lib/offers/window";
import { publicOfferUpsertSchema } from "../lib/validation/schemas";
import { isFixtureOffer } from "../lib/offers/fixtures";

const prisma = new PrismaClient();
let passed = 0;
let failed = 0;
const created: string[] = [];

function assert(cond: boolean, msg: string) {
  if (cond) {
    passed += 1;
    console.log(`ok   ${msg}`);
  } else {
    failed += 1;
    console.error(`FAIL ${msg}`);
  }
}

async function rejects(fn: () => Promise<unknown>, code: string, msg: string) {
  try {
    await fn();
    assert(false, `${msg} (no error)`);
  } catch (e) {
    const got = e instanceof Error ? e.message : String(e);
    assert(got === code, `${msg} → ${code}${got === code ? "" : ` (got ${got})`}`);
  }
}

const HOUR = 3_600_000;

async function make(slug: string, extra: Record<string, unknown> = {}) {
  const offer = await createPublicCuratedOffer({
    slug: `zz-offreg-${slug}`,
    titleAr: "عرض فحص الجدولة",
    titleEn: "Schedule check",
    summaryAr: "وصف عربي",
    summaryEn: "English summary",
    imagePath: "/uploads/offers/zz-offreg.webp",
    audience: "both",
    ...extra,
  });
  created.push(offer.id);
  return offer;
}

async function main() {
  // ---- owner wording is never treated as test data (an offer titled
  // «عرض تجريبي» used to vanish from the store while the admin said "live")
  assert(!isFixtureOffer({ slug: "ard-tjryby", titleAr: "عرض تجريبي للتجار" }), "«تجريبي» in a title is a real offer");
  assert(!isFixtureOffer({ slug: "test-offer-1", titleAr: "عرض" }), "a slug starting test- is a real offer");
  assert(!isFixtureOffer({ slug: "demo-day", titleAr: "عرض" }), "a slug starting demo- is a real offer");
  assert(isFixtureOffer({ slug: "reg-gate-x-1", titleAr: "x" }), "reg-gate- fixtures stay hidden");
  assert(isFixtureOffer({ slug: "x", titleAr: "فحص البوابة (قيد التفاوض)" }), "gate fixture title stays hidden");
  {
    const real = await make(`trial-${Date.now()}`, { titleAr: "عرض تجريبي للتجار والعملاء" });
    await setPublicOfferStatus(real.id, "published");
    const pub = await listPublishedPublicOffers();
    const trd = await listPublishedTraderOffers();
    assert(pub.some((o) => o.id === real.id), "«عرض تجريبي» shows on the public offers page");
    assert(trd.some((o) => o.id === real.id), "«عرض تجريبي» shows in the trader portal");
  }

  // ---- pure helpers
  const now = new Date("2027-01-10T12:00:00Z");
  assert(offerLiveState({ status: "draft" }, now) === "draft", "draft stays draft");
  assert(offerLiveState({ status: "unpublished" }, now) === "hidden", "unpublished is hidden");
  assert(offerLiveState({ status: "published" }, now) === "live", "published with no window is live");
  assert(
    offerLiveState({ status: "published", startsAt: new Date(now.getTime() + HOUR) }, now) ===
      "scheduled",
    "future start is scheduled"
  );
  assert(
    offerLiveState({ status: "published", endsAt: new Date(now.getTime() - 1) }, now) === "ended",
    "past end is ended"
  );
  assert(
    offerLiveState({ status: "published", endsAt: now }, now) === "ended",
    "end moment itself is ended (exclusive)"
  );
  assert(
    offerLiveState(
      {
        status: "published",
        startsAt: new Date(now.getTime() - HOUR),
        endsAt: new Date(now.getTime() + HOUR),
      },
      now
    ) === "live",
    "inside the window is live"
  );
  assert(parseOfferMoment("") === null && parseOfferMoment("nonsense") === null, "bad moments → null");
  assert(parseOfferMoment("2027-01-10T12:00:00.000Z")?.getTime() === now.getTime(), "ISO moment parses");
  const pts = parseOfferHighlights("- one\n\n• two\nthree\nfour\nfive\nsix");
  assert(pts.length === 5 && pts[0] === "one" && pts[1] === "two", "highlights: bullets stripped, max five");
  const left = timeLeft(new Date(now.getTime() + 26 * HOUR + 5 * 60_000), now);
  assert(left?.days === 1 && left.hours === 2 && left.minutes === 5, "time left counts days, hours, minutes");
  assert(timeLeft(now, now) === null, "time left is null at the end");

  // ---- templates
  assert(OFFER_TEMPLATES.length === 6, "six templates");
  for (const t of OFFER_TEMPLATES) {
    const info = OFFER_TEMPLATE_INFO[t];
    assert(
      Boolean(info.name.ar && info.name.en && info.use.ar && info.use.en && info.starter.badge.ar),
      `template ${t} has Arabic and English words`
    );
  }
  assert(offerTemplateOf("nope") === "edition" && offerTemplateOf("solo") === "solo", "unknown template → edition");
  assert(offerTemplateIsWide("nocturne") && !offerTemplateIsWide("edition"), "wide templates flagged");
  assert(
    !publicOfferUpsertSchema.safeParse({ template: "bogus" }).success,
    "schema refuses an unknown template"
  );
  assert(
    !publicOfferUpsertSchema.safeParse({ badgeAr: "x".repeat(61) }).success,
    "schema refuses a ribbon over 60 characters"
  );

  // ---- database: window filter on every public read
  const live = await make("live", { template: "nocturne", badgeAr: "لفترة محدودة" });
  await setPublicOfferStatus(live.id, "published");
  const future = await make("future", { startsAt: new Date(Date.now() + 48 * HOUR) });
  await setPublicOfferStatus(future.id, "published");
  const windowed = await make("windowed", {
    startsAt: new Date(Date.now() - HOUR),
    endsAt: new Date(Date.now() + HOUR),
  });
  await setPublicOfferStatus(windowed.id, "published");

  const pub = await listPublishedPublicOffers();
  const trader = await listPublishedTraderOffers();
  const ids = new Set(pub.map((o) => o.id));
  const tids = new Set(trader.map((o) => o.id));
  assert(ids.has(live.id) && tids.has(live.id), "live offer listed for customers and traders");
  assert(ids.has(windowed.id), "offer inside its window is listed");
  assert(!ids.has(future.id) && !tids.has(future.id), "scheduled offer not listed yet");
  assert((await getPublishedPublicOfferBySlug(future.slug)) === null, "scheduled offer page is 404");

  // Ending: move the end into the past directly, as time passing would.
  await prisma.publicCuratedOffer.update({
    where: { id: windowed.id },
    data: { endsAt: new Date(Date.now() - 1000) },
  });
  assert(
    !(await listPublishedPublicOffers()).some((o) => o.id === windowed.id),
    "offer disappears once its end passes"
  );
  assert((await getPublishedPublicOfferBySlug(windowed.slug)) === null, "ended offer page is 404");

  // ---- guards
  await rejects(
    () => setPublicOfferStatus(windowed.id, "published"),
    "PUBLISH_ENDED",
    "re-publishing an ended offer is refused"
  );
  await rejects(
    () =>
      updatePublicCuratedOffer(live.id, {
        titleAr: "",
        summaryAr: "وصف",
      }),
    "PUBLISH_NEEDS_TITLE_AR",
    "a live offer cannot lose its Arabic title"
  );
  await rejects(
    () =>
      updatePublicCuratedOffer(live.id, {
        titleAr: "عنوان",
        summaryAr: "وصف",
        startsAt: new Date(Date.now() + 2 * HOUR),
        endsAt: new Date(Date.now() + HOUR),
      }),
    "OFFER_WINDOW_ORDER",
    "end before start is refused"
  );
  await rejects(
    () => make("bad-window", { startsAt: new Date(Date.now() + 2 * HOUR), endsAt: new Date(Date.now() + HOUR) }),
    "OFFER_WINDOW_ORDER",
    "create with end before start is refused"
  );

  // Extending the end brings it back.
  await updatePublicCuratedOffer(windowed.id, {
    titleAr: "عرض فحص الجدولة",
    summaryAr: "وصف عربي",
    endsAt: new Date(Date.now() + 24 * HOUR),
  });
  assert(
    (await listPublishedPublicOffers()).some((o) => o.id === windowed.id),
    "extending the end shows the offer again"
  );

  // Update keeps unspecified presentation fields.
  await updatePublicCuratedOffer(live.id, { titleAr: "عنوان جديد", summaryAr: "وصف" });
  const kept = await prisma.publicCuratedOffer.findUnique({ where: { id: live.id } });
  assert(kept?.template === "nocturne" && kept.badgeAr === "لفترة محدودة", "update without template keeps template and ribbon");

  // ---- presentation
  const row = (await listPublishedPublicOffers()).find((o) => o.id === live.id)!;
  const ar = offerCardData({ ...row, highlightsAr: "أ\nب", imageAltAr: "" }, "ar");
  assert(ar.template === "nocturne" && ar.badge === "لفترة محدودة", "card data carries template and ribbon");
  assert(ar.highlights.length === 2, "card data splits highlights");
  assert(ar.imageAlt === ar.title, "missing alt falls back to the title");
  const en = offerCardData({ ...row, endsAt: new Date("2027-12-31T12:00:00Z") }, "en");
  assert(Boolean(en.untilLabel?.startsWith("Until ")), "English until label");
  assert(Boolean(offerCardData({ ...row, endsAt: new Date("2027-12-31T12:00:00Z") }, "ar").untilLabel?.startsWith("حتى")), "Arabic until label");

  // ---- default for old rows
  const plain = await make("plain");
  assert(plain.template === "edition" && plain.startsAt === null && plain.endsAt === null, "new offer defaults: edition, no window");
}

main()
  .catch((e) => {
    failed += 1;
    console.error(e);
  })
  .finally(async () => {
    if (created.length > 0) {
      await prisma.publicCuratedOffer.deleteMany({ where: { id: { in: created } } });
    }
    await prisma.$disconnect();
    console.log(`\noffers regression: ${passed} passed, ${failed} failed`);
    process.exit(failed > 0 ? 1 : 0);
  });
