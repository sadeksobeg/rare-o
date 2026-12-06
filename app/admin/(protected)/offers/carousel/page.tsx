import Link from "next/link";
import { ArrowDown, ArrowUp, Eye, EyeOff, Pencil, Plus } from "lucide-react";
import { OffersNav } from "@/components/admin/offers-nav";
import { PromoCarousel } from "@/components/promo/promo-carousel";
import { PROMO_LABELS, toPromoSlide } from "@/components/promo/promo-carousel-section";
import { movePromoBandAction, setPromoBandStatusAction } from "@/app/actions";
import { formatAdminDate } from "@/lib/i18n/admin-format";
import { getRequestDictionary } from "@/lib/i18n/server";
import { promoAdminCopy } from "@/lib/promos/admin-copy";
import { listPromoBandsForAdmin } from "@/lib/promos/service";

export const dynamic = "force-dynamic";

/** Every slide, in the order the carousel plays them, each with its own small preview. */
export default async function AdminCarouselPage() {
  const { locale } = await getRequestDictionary();
  const ar = locale === "ar";
  const c = promoAdminCopy(locale);
  const rows = await listPromoBandsForAdmin();
  const now = Date.now();
  const stateOf = (r: (typeof rows)[number]) => {
    if (r.status !== "published") return "draft" as const;
    if (r.startsAt && r.startsAt.getTime() > now) return "scheduled" as const;
    if (r.endsAt && r.endsAt.getTime() < now) return "ended" as const;
    return "live" as const;
  };
  const stateLabel = { draft: c.draft, scheduled: c.scheduled, ended: c.ended, live: c.live };
  const live = rows.filter((r) => stateOf(r) === "live").length;

  return (
    <section className="rad-root space-y-4 pb-8">
      <OffersNav current="carousel" ar={ar} slides={rows.length} />
      <div className="rad-phead">
        <div>
          <h1>{c.title}</h1>
          <p>{c.lead}</p>
        </div>
        <div className="rad-pact">
          <Link href="/admin/offers/carousel/new" className="rad-btn rad-pri" prefetch={false}>
            <Plus width={16} height={16} strokeWidth={1.5} aria-hidden />
            {c.newSlide}
          </Link>
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="rad-card rad-empty" style={{ padding: 40 }}>
          <b>{c.empty}</b>
          <span>{c.emptyBody}</span>
          <Link href="/admin/offers/carousel/new" className="rad-btn rad-pri" prefetch={false} style={{ marginTop: 12 }}>
            <Plus width={16} height={16} strokeWidth={1.5} aria-hidden />
            {c.newSlide}
          </Link>
        </div>
      ) : (
        <>
          <p className="rad-slide__meta" role="status">
            {ar ? `${live} شريحة تظهر الآن` : `${live} live now`}
          </p>
          <ol className="rad-slides" aria-label={c.title}>
            {rows.map((r, i) => {
              const st = stateOf(r);
              const slide = toPromoSlide(r, locale);
              const title = slide.title || r.slug;
              return (
                <li key={r.id} className="rad-slide">
                  <Link href={`/admin/offers/carousel/${r.id}`} className="rad-slide__thumb" prefetch={false} aria-label={`${c.edit}: ${title}`}>
                    <PromoCarousel slides={[slide]} labels={PROMO_LABELS[locale]} rtl={ar} variant="preview" still />
                  </Link>
                  <div className="rad-slide__body">
                    <b>{title}</b>
                    <div className="rad-slide__meta">
                      <span className="rad-slide__pill" data-state={st}>
                        {stateLabel[st]}
                      </span>
                      <span className="rad-slide__pill">{c.audience[r.audience as "public" | "trader" | "both"] ?? r.audience}</span>
                      <span className="rad-slide__pill">{c.themes[r.theme] ?? r.theme}</span>
                      {r.startsAt || r.endsAt ? (
                        <span>
                          {r.startsAt ? formatAdminDate(r.startsAt, locale) : "…"} → {r.endsAt ? formatAdminDate(r.endsAt, locale) : "…"}
                        </span>
                      ) : null}
                    </div>
                  </div>
                  <div className="rad-slide__acts">
                    <form action={movePromoBandAction}>
                      <input type="hidden" name="id" value={r.id} />
                      <input type="hidden" name="dir" value="-1" />
                      <button type="submit" className="rad-slide__icon" disabled={i === 0} aria-label={c.up}>
                        <ArrowUp width={16} height={16} strokeWidth={1.5} aria-hidden />
                      </button>
                    </form>
                    <form action={movePromoBandAction}>
                      <input type="hidden" name="id" value={r.id} />
                      <input type="hidden" name="dir" value="1" />
                      <button type="submit" className="rad-slide__icon" disabled={i === rows.length - 1} aria-label={c.down}>
                        <ArrowDown width={16} height={16} strokeWidth={1.5} aria-hidden />
                      </button>
                    </form>
                    <form action={setPromoBandStatusAction}>
                      <input type="hidden" name="id" value={r.id} />
                      <input type="hidden" name="status" value={r.status === "published" ? "draft" : "published"} />
                      <button type="submit" className="rad-btn rad-gh" aria-label={`${r.status === "published" ? c.hide : c.publish}: ${title}`}>
                        {r.status === "published" ? (
                          <EyeOff width={15} height={15} strokeWidth={1.5} aria-hidden />
                        ) : (
                          <Eye width={15} height={15} strokeWidth={1.5} aria-hidden />
                        )}
                        {r.status === "published" ? c.hide : c.publish}
                      </button>
                    </form>
                    <Link href={`/admin/offers/carousel/${r.id}`} className="rad-btn rad-gh" prefetch={false}>
                      <Pencil width={15} height={15} strokeWidth={1.5} aria-hidden />
                      {c.edit}
                    </Link>
                  </div>
                </li>
              );
            })}
          </ol>
        </>
      )}
    </section>
  );
}
