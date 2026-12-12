/**
 * Regression fixtures that must never reach the storefront.
 *
 * Only markers the test scripts write (scripts/week3-regression.ts and the
 * seed demo product) belong here. Words an owner might type — «تجريب»,
 * "test", a slug that happens to start with test-/demo- — must not: a real
 * offer titled «عرض تجريبي» was hidden from traders and customers while the
 * admin still called it live.
 */
const FIXTURE_SLUG_PREFIX = "reg-gate-";
const FIXTURE_TITLE_AR = "فحص البوابة";
const FIXTURE_SUMMARY_AR = "يجب نشره";
const FIXTURE_SUMMARY_EN = "must publish";
const FIXTURE_PRODUCT_SLUG = "demo-string-instrument";

export const STOREFRONT_OFFER_EXCLUDE = {
  OR: [
    { slug: { startsWith: FIXTURE_SLUG_PREFIX } },
    { titleAr: { contains: FIXTURE_TITLE_AR } },
    { summaryAr: { contains: FIXTURE_SUMMARY_AR } },
    { summaryEn: { contains: FIXTURE_SUMMARY_EN, mode: "insensitive" as const } },
    { product: { is: { slug: FIXTURE_PRODUCT_SLUG } } },
  ],
};

/** Same rule as STOREFRONT_OFFER_EXCLUDE, for rows already loaded. */
export function isFixtureOffer(o: {
  slug: string;
  titleAr?: string | null;
  summaryAr?: string | null;
  summaryEn?: string | null;
  product?: { slug?: string | null } | null;
}): boolean {
  return (
    o.slug.startsWith(FIXTURE_SLUG_PREFIX) ||
    (o.titleAr ?? "").includes(FIXTURE_TITLE_AR) ||
    (o.summaryAr ?? "").includes(FIXTURE_SUMMARY_AR) ||
    (o.summaryEn ?? "").toLowerCase().includes(FIXTURE_SUMMARY_EN) ||
    o.product?.slug === FIXTURE_PRODUCT_SLUG
  );
}
