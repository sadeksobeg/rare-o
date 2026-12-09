import "@/styles/newyear-lab.css";
import Link from "next/link";
import type { Metadata } from "next";
import { Gift, Sparkles } from "lucide-react";
import { CouponCard, artFromCampaign } from "@/components/coupons/coupon-art";
import { ChestStage, type StageCopy } from "@/components/coupons/newyear/chest-stage";
import { CopyCode } from "@/components/coupons/newyear/copy-code";
import { Countdown } from "@/components/coupons/newyear/countdown";
import { NewYearSky } from "@/components/coupons/newyear/sky";
import { fontClass } from "@/app/fonts";
import { prisma } from "@/lib/db/prisma";
import { listDrops } from "@/lib/coupons/drops";
import { requireLabAccess } from "@/lib/coupons/lab";
import { editorialImageForProduct } from "@/lib/storefront/editorial-image";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  robots: { index: false, follow: false, nocache: true },
};

const MIDNIGHT = "2027-01-01T00:00:00+03:00";

const T = {
  ar: {
    ribbon: "معاينة مخفية · لا يراها العملاء حتى الاعتماد",
    eyebrow: "رير عود · ليلة رأس السنة",
    title: "عامٌ جديد، بعطرٍ نادر",
    lead: "أربع ليالٍ من الخزائن المقفلة. في كل ليلة يفتح كل رقم هاتف صندوقاً واحداً، وفي داخله هدية تنتظر صاحبها — من خصم لطيف إلى خزنة الأساطير.",
    units: ["يوم", "ساعة", "دقيقة", "ثانية"] as [string, string, string, string],
    done: "كل عام وأنتم بعطر",
    cta: "اذهب إلى الخزائن",
    chestsTitle: "خزائن 2027",
    chestsSub: "ثلاثة صناديق، واحد فقط لك في كل دروب. السحب يتم على خوادمنا بعدالة تامة، والنِّسب معلنة بالأسفل.",
    timelineTitle: "مواعيد الدروبات",
    timelineSub: "كل الأوقات بتوقيت دمشق.",
    state: { live: "مفتوح الآن", upcoming: "قريباً", ended: "انتهى", soldout: "نفدت الخزائن" },
    oddsTitle: "النِّسب، بشفافية",
    oddsSub: "احتمال كل ندرة في الدروب الحالي، وما تبقّى منها لحظة تحميل الصفحة.",
    left: "تبقّى",
    ticketTitle: "تذكرة السنة الجديدة",
    ticketSub: "كوبون عام للجميع طوال الموسم، يُرسل مع الطلب على واتساب.",
    copy: "انسخ",
    copied: "نُسخ",
    terms: ["على القطع غير المخفّضة", "مرة واحدة لكل رقم هاتف", "لا يُجمع مع كوبون آخر في الطلب نفسه"],
    productsTitle: "قطعٌ تليق بالبداية",
    faqTitle: "أسئلة قبل أن تفتح",
    faq: [
      ["كيف أفتح صندوقاً؟", "أدخل رقم هاتفك ثم اختر صندوقاً واحداً من الثلاثة. يحق لكل رقم صندوق واحد في كل دروب، وتستطيع العودة في الدروب التالي."],
      ["هل النتيجة عادلة؟", "نعم. الجائزة تُسحب على خوادمنا لحظة النقر، بالنِّسب المعلنة في هذه الصفحة، ولكل جائزة كمية محدودة. الصناديق الثلاثة تجربة واحدة، واختيارك لا يغيّر الاحتمال."],
      ["كيف أستخدم الكود؟", "الكود مرتبط برقم هاتفك. أضف القطع إلى السلة، واكتب الكود في نموذج الطلب بالرقم نفسه، ثم أرسل طلبك على واتساب كالمعتاد."],
      ["ماذا لو أُلغي الطلب؟", "يعود الكوبون إليك تلقائياً ما دام ضمن مدة صلاحيته."],
      ["أين أجد هداياي لاحقاً؟", "في محفظتك على هذا الجهاز، أو اطلب من فريق الدعم رابط محفظتك على واتساب."],
    ],
    stage: {
      phoneLabel: "رقم الهاتف",
      phonePlaceholder: "+963 9xx xxx xxx",
      phoneGo: "ابدأ",
      phoneBad: "اكتب رقم هاتف صحيحاً مع رمز الدولة.",
      pick: "اختر صندوقاً واحداً…",
      chest: "الصندوق",
      opening: "الصندوق يُفتح…",
      again: "فتحت صندوقك في هذا الدروب من قبل — هذه جائزتك.",
      copy: "انسخ الكود",
      copied: "نُسخ",
      wallet: "محفظتي",
      use: "كيف أستخدمه",
      upcoming: "الدروب التالي يُفتح بعد",
      ended: "انتهت خزائن هذا الموسم. شكراً لأنك كنت معنا.",
      soldout: "نفدت خزائن هذا الدروب. انتظر الدروب التالي.",
      units: ["يوم", "ساعة", "دقيقة", "ثانية"],
      rarity: { common: "عادي", rare: "نادر", epic: "ملحمي", legendary: "أسطوري" },
      errors: {
        NO_DROP: "هذا الدروب غير موجود.",
        NOT_LIVE: "الدروب غير مفتوح الآن.",
        SOLD_OUT: "نفدت الخزائن في هذا الدروب.",
        PHONE: "اكتب رقم هاتف صحيحاً.",
        BUSY: "ازدحام لحظي، حاول بعد ثوانٍ.",
        RATE: "محاولات كثيرة. انتظر دقائق ثم حاول.",
        HIDDEN: "هذه الصفحة غير متاحة.",
      },
      remaining: "صناديق متبقية:",
      privacy: "نستخدم الرقم لربط الهدية بك فقط، ولا نرسل أي رسالة دون طلبك.",
    } satisfies StageCopy,
  },
  en: {
    ribbon: "Hidden preview · customers cannot see this until approval",
    eyebrow: "Rare Oud · New Year's Eve",
    title: "A new year, a rare scent",
    lead: "Four nights of locked chests. Each night every phone number opens one chest, and inside waits a gift — from a gentle discount to the legend's chest.",
    units: ["days", "hours", "minutes", "seconds"] as [string, string, string, string],
    done: "Happy New Year",
    cta: "Go to the chests",
    chestsTitle: "The 2027 chests",
    chestsSub: "Three chests, one is yours in every drop. The draw happens on our servers, fairly, and the odds are published below.",
    timelineTitle: "Drop schedule",
    timelineSub: "All times are Damascus time.",
    state: { live: "Open now", upcoming: "Soon", ended: "Ended", soldout: "Sold out" },
    oddsTitle: "The odds, openly",
    oddsSub: "The chance of each rarity in the current drop, and what was left when the page loaded.",
    left: "left",
    ticketTitle: "The New Year ticket",
    ticketSub: "A coupon for everyone all season, sent with your order on WhatsApp.",
    copy: "Copy",
    copied: "Copied",
    terms: ["On pieces not already on sale", "Once per phone number", "One coupon per order"],
    productsTitle: "Pieces worthy of a beginning",
    faqTitle: "Before you open",
    faq: [
      ["How do I open a chest?", "Enter your phone number, then pick one of the three chests. Each number gets one chest per drop, and you can come back for the next drop."],
      ["Is it fair?", "Yes. The prize is drawn on our servers the moment you tap, using the odds on this page, and each prize has a limited stock. The three chests are one experience; your choice does not change the odds."],
      ["How do I use the code?", "The code belongs to your phone number. Add pieces to your cart, enter the code in the request form with the same number, then send your request on WhatsApp as usual."],
      ["What if the order is cancelled?", "The coupon comes back to you automatically while it is still valid."],
      ["Where do I find my gifts later?", "In your wallet on this device, or ask our support team for your wallet link on WhatsApp."],
    ],
    stage: {
      phoneLabel: "Phone number",
      phonePlaceholder: "+963 9xx xxx xxx",
      phoneGo: "Start",
      phoneBad: "Enter a valid phone number with the country code.",
      pick: "Pick one chest…",
      chest: "Chest",
      opening: "The chest is opening…",
      again: "You already opened your chest in this drop — here is your prize.",
      copy: "Copy code",
      copied: "Copied",
      wallet: "My wallet",
      use: "How to use it",
      upcoming: "The next drop opens in",
      ended: "This season's chests are over. Thank you for being with us.",
      soldout: "This drop is sold out. Wait for the next one.",
      units: ["days", "hours", "minutes", "seconds"],
      rarity: { common: "Common", rare: "Rare", epic: "Epic", legendary: "Legendary" },
      errors: {
        NO_DROP: "This drop does not exist.",
        NOT_LIVE: "The drop is not open right now.",
        SOLD_OUT: "This drop is sold out.",
        PHONE: "Enter a valid phone number.",
        BUSY: "A brief rush, try again in a few seconds.",
        RATE: "Too many tries. Wait a few minutes.",
        HIDDEN: "This page is not available.",
      },
      remaining: "Chests left:",
      privacy: "We use the number only to tie the gift to you, and never message you unasked.",
    } satisfies StageCopy,
  },
};

const dt = (d: Date, lang: "ar" | "en") =>
  new Intl.DateTimeFormat(lang === "ar" ? "ar-SY-u-nu-latn" : "en-GB", { weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit", timeZone: "Asia/Damascus" }).format(d);

export default async function NewYearLabPage({ searchParams }: { searchParams: Promise<{ lang?: string }> }) {
  await requireLabAccess();
  const lang: "ar" | "en" = (await searchParams).lang === "en" ? "en" : "ar";
  const t = T[lang];
  const [drops, ticket, products] = await Promise.all([
    listDrops(),
    prisma.couponCode.findUnique({ where: { code: "NEWYEAR27" }, include: { campaign: true } }),
    prisma.product.findMany({
      where: { status: "published", retailPrice: { not: null } },
      orderBy: [{ updatedAt: "desc" }],
      take: 4,
      select: { id: true, slug: true, nameAr: true, nameEn: true, retailPrice: true, currency: true, category: { select: { slug: true } }, images: { where: { kind: "image" }, orderBy: { sortOrder: "asc" }, take: 1, select: { path: true } } },
    }),
  ]);
  const current = drops.find((d) => d.state === "live") ?? drops.find((d) => d.state === "upcoming") ?? null;
  const origin = "https://rareoud.com";
  const ticketArt =
    ticket && ticket.campaign.status !== "archived"
      ? artFromCampaign(
          { ...ticket.campaign, value: Number(ticket.campaign.value), maxDiscount: ticket.campaign.maxDiscount == null ? null : Number(ticket.campaign.maxDiscount) },
          ticket,
          lang,
          origin
        )
      : null;

  return (
    <div data-lab="newyear" dir={lang === "ar" ? "rtl" : "ltr"} lang={lang} className={`${fontClass("ar")} ${fontClass("en")}`}>
      <NewYearSky />
      <div className="ny-content">
        <div className="ny-ribbon">
          <Sparkles size={14} strokeWidth={1.5} aria-hidden />
          {t.ribbon}
          <Link href={lang === "ar" ? "?lang=en" : "?"} className="underline underline-offset-4">
            {lang === "ar" ? "English" : "العربية"}
          </Link>
        </div>

        <header className="ny-hero">
          <div>
            <p className="ny-eyebrow">{t.eyebrow}</p>
            <h1 className="sr-only">2027 — {t.title}</h1>
            <div className="ny-year ny-num" aria-hidden dir="ltr">
              {"2027".split("").map((c, i) => (
                <span key={i} className="ny-digit">{c}</span>
              ))}
              {[
                [8, 12, 0],
                [88, 20, 1.1],
                [46, 86, 2.2],
                [70, 4, 0.6],
              ].map(([x, y, d], i) => (
                <span key={`s${i}`} className="ny-sparkle" style={{ insetInlineStart: `${x}%`, top: `${y}%`, animationDelay: `${d}s` }} />
              ))}
            </div>
            <p className="ny-title ny-display" aria-hidden>{t.title}</p>
            <p className="ny-lead">{t.lead}</p>
            <Countdown to={MIDNIGHT} labels={t.units} doneText={t.done} />
            <a href="#chests" className="ny-cta">
              <Gift size={18} strokeWidth={1.5} aria-hidden />
              {t.cta}
            </a>
          </div>
        </header>

        <section id="chests" className="ny-section">
          <h2 className="ny-h2 ny-display">{t.chestsTitle}</h2>
          <p className="ny-sub">{t.chestsSub}</p>
          <ChestStage
            lang={lang}
            origin={origin}
            copy={t.stage}
            drop={
              current
                ? {
                    slug: current.slug,
                    title: lang === "ar" ? current.titleAr : current.titleEn,
                    story: lang === "ar" ? current.storyAr : current.storyEn,
                    startsAt: current.startsAt.toISOString(),
                    endsAt: current.endsAt.toISOString(),
                    state: current.state,
                    remaining: current.remaining,
                  }
                : null
            }
          />
        </section>

        {drops.length ? (
          <section className="ny-section !pt-0">
            <h2 className="ny-h2 ny-display">{t.timelineTitle}</h2>
            <p className="ny-sub">{t.timelineSub}</p>
            <ol className="ny-timeline">
              {drops.map((d, i) => (
                <li key={d.id} className={`ny-drop is-${d.state}`}>
                  <span className="ny-node ny-num" aria-hidden>{["I", "II", "III", "IV", "V", "VI"][i] ?? i + 1}</span>
                  <div className="ny-glass ny-card">
                    <h3 className="ny-display text-xl">{lang === "ar" ? d.titleAr : d.titleEn}</h3>
                    <p className="mt-1 text-sm text-[color:var(--plum-200)]">{dt(d.startsAt, lang)}</p>
                    <span className="ny-chip">{t.state[d.state]}</span>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        ) : null}

        {current ? (
          <section className="ny-section !pt-0">
            <div className="ny-glass mx-auto max-w-3xl p-6 sm:p-10">
              <h2 className="ny-h2 ny-display">{t.oddsTitle}</h2>
              <p className="ny-sub">{t.oddsSub}</p>
              <div className="ny-odds mt-8">
                {current.odds.map((o) => (
                  <div key={o.rarity} className={`ny-odd r-${o.rarity}`}>
                    <span className="font-semibold">
                      {t.stage.rarity[o.rarity]} · <span className="text-[color:var(--plum-200)]">{lang === "ar" ? o.labelAr : o.labelEn}</span>
                    </span>
                    <span className="ny-bar" aria-hidden>
                      <i style={{ "--p": Math.max(0.02, o.percent / 100) } as React.CSSProperties} />
                    </span>
                    <span className="ny-num text-lg" dir="ltr">{o.percent}%</span>
                    <span className="col-span-3 -mt-2 text-xs text-[color:var(--plum-200)]">
                      {t.left} <bdi dir="ltr">{o.remaining}</bdi>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </section>
        ) : null}

        {ticketArt && ticket ? (
          <section className="ny-section !pt-0">
            <h2 className="ny-h2 ny-display">{t.ticketTitle}</h2>
            <p className="ny-sub">{t.ticketSub}</p>
            <div className="ny-ticket mx-auto mt-10 max-w-3xl">
              <CouponCard d={ticketArt} id="ny-ticket" />
            </div>
            <div className="mt-8 text-center">
              <CopyCode code={ticket.code} label={t.copy} done={t.copied} />
              <ul className="mt-5 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-[color:var(--plum-200)]">
                {t.terms.map((x) => (
                  <li key={x}>✦ {x}</li>
                ))}
              </ul>
            </div>
          </section>
        ) : null}

        {products.length ? (
          <section className="ny-section !pt-0">
            <h2 className="ny-h2 ny-display">{t.productsTitle}</h2>
            <div className="ny-products">
              {products.map((p) => {
                const img = editorialImageForProduct({ path: p.images[0]?.path, categorySlug: p.category?.slug, seed: p.slug });
                return (
                  <a key={p.id} href={`/${lang}/product/${p.slug}`} className="ny-glass ny-product block">
                    <div className="ny-img">{/* eslint-disable-next-line @next/next/no-img-element -- lab preview, same files the catalog serves */}
                      {img ? <img src={img} alt="" loading="lazy" /> : null}</div>
                    <div className="p-4">
                      <h3 className="font-semibold">{lang === "ar" ? p.nameAr : p.nameEn || p.nameAr}</h3>
                      <p className="ny-num mt-1 text-lg text-[color:var(--amber-400)]" dir="ltr">
                        {Number(p.retailPrice).toLocaleString("en")} {p.currency}
                      </p>
                    </div>
                  </a>
                );
              })}
            </div>
          </section>
        ) : null}

        <section className="ny-section !pt-0">
          <h2 className="ny-h2 ny-display">{t.faqTitle}</h2>
          <div className="ny-glass mx-auto mt-10 max-w-3xl">
            {t.faq.map(([q, a]) => (
              <details key={q} className="ny-faq">
                <summary>{q}</summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </section>

        <footer className="pb-16 text-center text-sm text-[color:var(--plum-200)]">
          <p className="ny-num tracking-[0.4em]">RARE OUD · MMXXVII</p>
        </footer>
      </div>
    </div>
  );
}
