import { OffersNav } from "@/components/admin/offers-nav";
import {
  OffersListView,
  type OffersListRow,
} from "@/components/admin/rad/offers-list-view";
import { formatAdminDate } from "@/lib/i18n/admin-format";
import { liveStateTone, offerAdminCopy } from "@/lib/offers/admin-copy";
import { offerFrames } from "@/lib/offers/gallery";
import { OFFER_TEMPLATE_INFO, offerTemplateOf } from "@/lib/offers/templates";
import { OFFER_LIVE_STATES, offerLiveState } from "@/lib/offers/window";
import { getRequestDictionary } from "@/lib/i18n/server";
import { listPublicOffersForAdmin } from "@/lib/offers/service";
import { isFixtureOffer } from "@/lib/offers/fixtures";

export default async function AdminOffersPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; q?: string; deleted?: string }>;
}) {
  const { tab: tabRaw, q: qRaw, deleted } = await searchParams;
  const { locale, dict } = await getRequestDictionary();
  const ar = locale === "ar";
  const a = dict.admin;
  const u = dict.adminUi;
  const copy = offerAdminCopy(locale);
  const now = new Date();
  const offers = (await listPublicOffersForAdmin()).map((o) => ({
    ...o,
    // Same rule as the storefront query, so "live" here always means visible there.
    live: isFixtureOffer(o) ? ("hidden" as const) : offerLiveState(o, now),
  }));
  const q = qRaw?.trim().toLowerCase() ?? "";
  const tab = tabRaw?.trim() || "all";

  const counts: Record<string, number> = { all: offers.length };
  for (const s of OFFER_LIVE_STATES) {
    counts[s] = offers.filter((o) => o.live === s).length;
  }

  const filtered = offers.filter((o) => {
    if (tab !== "all" && o.live !== tab) return false;
    if (!q) return true;
    const titleAr = o.titleAr || "";
    const titleEn = o.titleEn || "";
    const hay = [o.slug, titleAr, titleEn, o.dealProposal?.reference ?? ""]
      .join(" ")
      .toLowerCase();
    return hay.includes(q);
  });

  const rows: OffersListRow[] = filtered.map((o) => {
    const frame = offerFrames(o)[0];
    const fmtDay = (d: Date) => formatAdminDate(d, locale);
    const windowLabel =
      o.startsAt || o.endsAt
        ? [
            o.startsAt ? `${copy.startsOn} ${fmtDay(o.startsAt)}` : null,
            o.endsAt ? `${copy.endsOn} ${fmtDay(o.endsAt)}` : null,
          ]
            .filter(Boolean)
            .join(" · ")
        : copy.noLimit;
    const title =
      locale === "ar"
        ? o.titleAr || o.titleEn || o.slug
        : o.titleEn || o.titleAr || o.slug;
    return {
      id: o.id,
      href: `/admin/offers/${o.id}`,
      title,
      slug: o.slug,
      statusLabel: copy.states[o.live],
      pillTone: liveStateTone(o.live),
      thumb: frame?.path ?? null,
      thumbPlate: frame?.plate === true,
      templateLabel: OFFER_TEMPLATE_INFO[offerTemplateOf(o.template)].name[locale],
      windowLabel,
      audienceLabel:
        o.audience === "trader"
          ? ar
            ? "التجّار"
            : "Traders"
          : o.audience === "public"
            ? ar
              ? "العملاء"
              : "Customers"
            : ar
              ? "الجميع"
              : "Everyone",
      sortOrder: o.sortOrder,
      dealRef: o.dealProposal?.reference ?? null,
      updatedLabel: formatAdminDate(o.updatedAt, locale),
    };
  });

  return (
    <>
    <OffersNav current="offers" ar={ar} />
    {deleted === "1" ? (
      <p role="status" className="rad-card mb-4 px-4 py-3 text-sm text-[color:var(--rad-tx)]">
        {copy.deletedNotice}
      </p>
    ) : null}
    <OffersListView
      title={a.offers}
      lead={u.offersLead}
      query={{ tab, q: qRaw?.trim() ?? "" }}
      tabs={[
        { value: "all", label: u.filterAll, count: counts.all },
        ...OFFER_LIVE_STATES.map((s) => ({
          value: s,
          label: copy.states[s],
          count: counts[s] ?? 0,
        })),
      ]}
      rows={rows}
      totalFiltered={filtered.length}
      labels={{
        listAria: a.offers,
        statusFilterAria: u.filterTabs,
        searchLabel: u.search,
        searchPlaceholder: ar
          ? "ابحث بالعنوان أو المرجع…"
          : "Search title or reference…",
        colTitle: ar ? "العنوان" : "Title",
        colStatus: a.colStatus,
        colAudience: ar ? "الجمهور" : "Audience",
        colOrder: ar ? "الترتيب" : "Order",
        colDeal: ar ? "الصفقة" : "Deal",
        colUpdated: ar ? "آخر تحديث" : "Updated",
        colWindow: copy.colWindow,
        colActions: ar ? "إجراءات" : "Actions",
        emptyTitle: u.emptyTitle,
        emptyBody: u.emptyBody,
        noResultsTitle: u.emptyTitle,
        noResultsBody: u.emptyBody,
        clearFilters: dict.catalog.clearFilters,
        resultsSummary: ar
          ? "عرض {n} عرضاً"
          : "Showing {n}",
        newOffer: u.newOffer,
      }}
    />
    </>
  );
}
