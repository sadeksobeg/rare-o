import "@/styles/newyear-lab.css";
import Link from "next/link";
import type { Metadata } from "next";
import { Crown, Gem, Gift, Percent, Sparkles, Truck } from "lucide-react";
import { OudStrings, StageLife } from "@/components/coupons/newyear/oud-strings";
import { Halo } from "@/components/coupons/newyear/halo";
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
    title: "عامٌ جديد",
    title2: "على وترٍ نادر",
    lead: "أربع ليالٍ، وفي كل ليلة خزائن عودٍ مقفلة. يفتح كل رقم هاتف خزنةً واحدة، وفي داخلها هدية لعازف — من ريشة الليلة إلى سلطنة 2027.",
    oudAlt: "عود بصدرٍ من خشب الأرز، مطعّم بالصدف وشمسيّتين محفورتين",
    units: ["يوم", "ساعة", "دقيقة", "ثانية"] as [string, string, string, string],
    done: "كل عام وأوتاركم مشدودة",
    cta: "افتح خزنتك",
    chestsTitle: "خزائن العود",
    chestsSub: "ثلاث خزائن، واحدة لك في كل ليلة. اختر خزنتك واسمع ما تخبّئه — السحب يجري على خوادمنا بعدالة، والنِّسب معلنة بالأسفل.",
    craftTitle: "كل هدية تبدأ من وتر",
    craftSub: "قطعٌ تُقتنى بالأذن قبل العين. هذه تفاصيل نصنعها ونختارها بعناية، وهي ما تعنيه هدايا هذه الليالي.",
    craft: [
      ["الشمسية", "قلب الصدر المحفور، منه يتنفّس الصوت.", "/brand/lab/shamsiya-star.webp"],
      ["الأوتار", "أحد عشر وتراً، خمسة أزواج وقرار.", "/brand/lab/strings.webp"],
      ["الريشة", "ريشةٌ واحدة، وألف نغمة.", "/brand/lab/risha.webp"],
      ["المفاتيح", "شدٌّ دقيق، ومقامٌ يُضبط بالأذن.", "/brand/lab/pegbox.webp"],
    ] as Array<[string, string, string]>,
    timelineTitle: "أربع ليالٍ، أربعة أوتار",
    timelineSub: "كل الأوقات بتوقيت دمشق.",
    state: { live: "مفتوح الآن", upcoming: "قريباً", ended: "انتهى", soldout: "نفدت الخزائن" },
    oddsTitle: "ما تخبّئه الخزائن",
    marquee: ["خصم حتى 20%", "شحن مجاني", "هدية 100$", "أربع ليالٍ فقط", "خزنة لكل رقم هاتف"],
    oddsSub: "احتمال كل هدية في الليلة الحالية، وما تبقّى منها لحظة تحميل الصفحة.",
    left: "تبقّى",
    ticketTitle: "تذكرة السنة الجديدة",
    ticketSub: "كوبون للجميع طوال الموسم على كل عود وكل قطعة غير مخفّضة، يُرسل مع طلبك على واتساب.",
    copy: "انسخ",
    copied: "نُسخ",
    terms: ["على القطع غير المخفّضة", "مرة واحدة لكل رقم هاتف", "لا يُجمع مع كوبون آخر في الطلب نفسه"],
    productsTitle: "أعوادٌ تليق بالبداية",
    faqTitle: "أسئلة قبل أن تفتح",
    faq: [
      ["كيف أفتح خزنة؟", "أدخل رقم هاتفك ثم اختر خزنة واحدة من الثلاث. لكل رقم خزنة واحدة في كل ليلة، وتستطيع العودة في الليلة التالية."],
      ["هل النتيجة عادلة؟", "نعم. الجائزة تُسحب على خوادمنا لحظة النقر، بالنِّسب المعلنة في هذه الصفحة، ولكل جائزة كمية محدودة. الخزائن الثلاث تجربة واحدة، واختيارك لا يغيّر الاحتمال."],
      ["كيف أستخدم الكود؟", "الكود مرتبط برقم هاتفك. أضف العود أو القطعة إلى قائمة الطلب، واكتب الكود في نموذج الطلب بالرقم نفسه، ثم أرسل طلبك على واتساب كالمعتاد."],
      ["هل أسمع الأوتار فعلاً؟", "نعم، إن شغّلت صوت العود. النغمات مسجّلة من عود حقيقي، ولا يعمل أي صوت قبل أن تطلبه."],
      ["ماذا لو أُلغي الطلب؟", "يعود الكوبون إليك تلقائياً ما دام ضمن مدة صلاحيته."],
      ["أين أجد هداياي لاحقاً؟", "في محفظتك على هذا الجهاز، أو اطلب من فريق الدعم رابط محفظتك على واتساب."],
    ],
    stage: {
      phoneLabel: "رقم الهاتف",
      phonePlaceholder: "+963 9xx xxx xxx",
      phoneGo: "ابدأ",
      phoneBad: "اكتب رقم هاتف صحيحاً مع رمز الدولة.",
      pick: "اختر خزنة واحدة…",
      chest: "الخزنة",
      opening: "الخزنة تُفتح…",
      again: "فتحت خزنتك في هذه الليلة من قبل — هذه هديتك.",
      copy: "انسخ الكود",
      copied: "نُسخ",
      wallet: "محفظتي",
      use: "كيف أستخدمه",
      upcoming: "الليلة التالية تُفتح بعد",
      ended: "انتهت خزائن هذا الموسم. شكراً لأنك عزفت معنا.",
      soldout: "نفدت خزائن هذه الليلة. انتظر الليلة التالية.",
      units: ["يوم", "ساعة", "دقيقة", "ثانية"],
      rarity: { common: "هدية", rare: "نادرة", epic: "ثمينة", legendary: "أسطورية" },
      chests: ["خزنة الشمسية", "خزنة الصدف", "خزنة الأرز"],
      teaser: "قد تخبّئ حتى 100$",
      valueTitle: "هديتك على أعوادنا",
      valueSub: "هكذا يصبح السعر بعد هديتك، على قطعٍ من مجموعتنا.",
      after: "وفّرت",
      freeShip: "+ شحن مجاني",
      minNote: "تنطبق على الطلبات من {min}",
      saleNote: "مخفّضة أصلاً — لا تُجمع مع الهدية",
      shop: "اختر عودك الآن",
      validUntil: "صالحة حتى",
      errors: {
        NO_DROP: "هذه الليلة غير موجودة.",
        NOT_LIVE: "الخزائن غير مفتوحة الآن.",
        SOLD_OUT: "نفدت خزائن هذه الليلة.",
        PHONE: "اكتب رقم هاتف صحيحاً.",
        BUSY: "ازدحام لحظي، حاول بعد ثوانٍ.",
        RATE: "محاولات كثيرة. انتظر دقائق ثم حاول.",
        HIDDEN: "هذه الصفحة غير متاحة.",
      },
      remaining: "خزائن متبقية:",
      privacy: "نستخدم الرقم لربط الهدية بك فقط، ولا نرسل أي رسالة دون طلبك.",
    } satisfies StageCopy,
  },
  en: {
    ribbon: "Hidden preview · customers cannot see this until approval",
    eyebrow: "Rare Oud · New Year's Eve",
    title: "A new year,",
    title2: "on a rare string",
    lead: "Four nights of locked oud cases. Each night every phone number opens one, and inside waits a gift for a player — from tonight's pick to the Saltana of 2027.",
    oudAlt: "An oud with a cedar face, mother-of-pearl inlay and two carved rosettes",
    units: ["days", "hours", "minutes", "seconds"] as [string, string, string, string],
    done: "Happy New Year — keep your strings tuned",
    cta: "Open your case",
    chestsTitle: "The oud cases",
    chestsSub: "Three cases, one is yours each night. Pick yours and hear what it hides — the draw happens on our servers, fairly, and the odds are published below.",
    craftTitle: "Every gift begins with a string",
    craftSub: "Pieces you collect with the ear before the eye. These are the details we make and choose with care, and what these nights' gifts are about.",
    craft: [
      ["The rosette", "The carved heart of the face, where the sound breathes.", "/brand/lab/shamsiya-star.webp"],
      ["The strings", "Eleven strings: five pairs and a bass.", "/brand/lab/strings.webp"],
      ["The risha", "One pick, a thousand notes.", "/brand/lab/risha.webp"],
      ["The pegbox", "Fine tension, a maqam tuned by ear.", "/brand/lab/pegbox.webp"],
    ] as Array<[string, string, string]>,
    timelineTitle: "Four nights, four strings",
    timelineSub: "All times are Damascus time.",
    state: { live: "Open now", upcoming: "Soon", ended: "Ended", soldout: "Sold out" },
    oddsTitle: "What the chests hide",
    marquee: ["Up to 20% off", "Free shipping", "A $100 gift", "Four nights only", "One chest per phone"],
    oddsSub: "The chance of each gift tonight, and what was left when the page loaded.",
    left: "left",
    ticketTitle: "The New Year ticket",
    ticketSub: "A coupon for everyone all season, on every oud and piece not already on sale, sent with your request on WhatsApp.",
    copy: "Copy",
    copied: "Copied",
    terms: ["On pieces not already on sale", "Once per phone number", "One coupon per order"],
    productsTitle: "Ouds worthy of a beginning",
    faqTitle: "Before you open",
    faq: [
      ["How do I open a case?", "Enter your phone number, then pick one of the three cases. Each number gets one case per night, and you can come back the next night."],
      ["Is it fair?", "Yes. The prize is drawn on our servers the moment you tap, using the odds on this page, and each prize has a limited stock. The three cases are one experience; your choice does not change the odds."],
      ["How do I use the code?", "The code belongs to your phone number. Add the oud or piece to your request list, enter the code in the request form with the same number, then send your request on WhatsApp as usual."],
      ["Can I really hear the strings?", "Yes, once you turn on the oud sound. The notes are recorded from a real oud, and nothing plays until you ask."],
      ["What if the order is cancelled?", "The coupon comes back to you automatically while it is still valid."],
      ["Where do I find my gifts later?", "In your wallet on this device, or ask our support team for your wallet link on WhatsApp."],
    ],
    stage: {
      phoneLabel: "Phone number",
      phonePlaceholder: "+963 9xx xxx xxx",
      phoneGo: "Start",
      phoneBad: "Enter a valid phone number with the country code.",
      pick: "Pick one case…",
      chest: "Case",
      opening: "The case is opening…",
      again: "You already opened your case tonight — here is your gift.",
      copy: "Copy code",
      copied: "Copied",
      wallet: "My wallet",
      use: "How to use it",
      upcoming: "The next night opens in",
      ended: "This season's cases are over. Thank you for playing with us.",
      soldout: "Tonight's cases are gone. Wait for the next night.",
      units: ["days", "hours", "minutes", "seconds"],
      rarity: { common: "Gift", rare: "Rare", epic: "Precious", legendary: "Legendary" },
      chests: ["The rosette chest", "The pearl chest", "The cedar chest"],
      teaser: "May hide up to $100",
      valueTitle: "Your gift on our ouds",
      valueSub: "This is the price after your gift, on pieces from our collection.",
      after: "You save",
      freeShip: "+ free shipping",
      minNote: "Applies to requests from {min}",
      saleNote: "Already on sale — not combined",
      shop: "Choose your oud now",
      validUntil: "Valid until",
      errors: {
        NO_DROP: "This night does not exist.",
        NOT_LIVE: "The cases are not open right now.",
        SOLD_OUT: "Tonight's cases are gone.",
        PHONE: "Enter a valid phone number.",
        BUSY: "A brief rush, try again in a few seconds.",
        RATE: "Too many tries. Wait a few minutes.",
        HIDDEN: "This page is not available.",
      },
      remaining: "Cases left:",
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
      // The ouds themselves, the finest first.
      where: { status: "published", retailPrice: { not: null }, category: { slug: { startsWith: "oud" } } },
      orderBy: [{ retailPrice: "desc" }],
      take: 4,
      select: { id: true, slug: true, nameAr: true, nameEn: true, retailPrice: true, compareAtPrice: true, currency: true, category: { select: { slug: true } }, images: { where: { kind: "image" }, orderBy: { sortOrder: "asc" }, take: 1, select: { path: true } } },
    }),
  ]);
  const stageProducts = products.map((p) => ({
    slug: p.slug,
    name: lang === "ar" ? p.nameAr : p.nameEn || p.nameAr,
    price: Number(p.retailPrice),
    compareAt: p.compareAtPrice == null ? null : Number(p.compareAtPrice),
    currency: p.currency ?? "USD",
    image: editorialImageForProduct({ path: p.images[0]?.path, categorySlug: p.category?.slug, seed: p.slug }) ?? null,
  }));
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
          <div className="ny-hero-copy">
            <p className="ny-eyebrow">{t.eyebrow}</p>
            <h1 className="ny-title ny-display">
              <span>{t.title}</span>
              <span className="ny-title-gold">{t.title2}</span>
            </h1>
            <p className="ny-lead">{t.lead}</p>
            <Countdown to={MIDNIGHT} labels={t.units} doneText={t.done} />
            <a href="#chests" className="ny-cta">
              <Gift size={18} strokeWidth={1.5} aria-hidden />
              {t.cta}
            </a>
          </div>
          <figure className="ny-oud">
            <span className="ny-spot" aria-hidden />
            <Halo />
            <StageLife />
            <span className="ny-bigyear ny-num" aria-hidden dir="ltr"><span>20</span><span>27</span></span>
            <OudStrings lang={lang} alt={t.oudAlt} />
          </figure>
        </header>

        <div className="ny-marquee" aria-hidden>
          <div>
            {[0, 1, 2].map((k) => (
              <span key={k}>
                {t.marquee.map((x) => (
                  <span key={x}>
                    <b>{x}</b>
                    <i>✦</i>
                  </span>
                ))}
              </span>
            ))}
          </div>
        </div>

        <section id="chests" className="ny-section">
          <h2 className="ny-h2 ny-display">{t.chestsTitle}</h2>
          <p className="ny-sub">{t.chestsSub}</p>
          <ChestStage
            lang={lang}
            origin={origin}
            copy={t.stage}
            products={stageProducts}
            shopHref={`/${lang}/catalog`}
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

        <section className="ny-section !pt-0">
          <h2 className="ny-h2 ny-display">{t.craftTitle}</h2>
          <p className="ny-sub">{t.craftSub}</p>
          <div className="ny-craft">
            {t.craft.map(([name, line, src]) => (
              <figure key={name}>
                {/* eslint-disable-next-line @next/next/no-img-element -- brand folio photograph */}
                <img src={src} alt="" loading="lazy" />
                <figcaption>
                  <b className="ny-display">{name}</b>
                  <span>{line}</span>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>

        {drops.length ? (
          <section className="ny-section !pt-0">
            <h2 className="ny-h2 ny-display">{t.timelineTitle}</h2>
            <p className="ny-sub">{t.timelineSub}</p>
            <ol className="ny-nights">
              {drops.map((d, i) => (
                <li key={d.id} className={`ny-night is-${d.state}`}>
                  <span className="ny-node ny-num" aria-hidden>{["I", "II", "III", "IV", "V", "VI"][i] ?? i + 1}</span>
                  <span className="ny-night-string" aria-hidden />
                  <div className="ny-glass ny-night-card">
                    <h3 className="ny-display text-2xl">{lang === "ar" ? d.titleAr : d.titleEn}</h3>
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
            <div>
              <h2 className="ny-h2 ny-display">{t.oddsTitle}</h2>
              <p className="ny-sub">{t.oddsSub}</p>
              <div className="ny-loot">
                {current.odds.map((o) => {
                  const Icon = { common: Percent, rare: Truck, epic: Gem, legendary: Crown }[o.rarity];
                  return (
                    <div key={o.rarity} className={`ny-loot-card r-${o.rarity}`}>
                      <span className="ny-loot-gem" aria-hidden>
                        <Icon size={26} strokeWidth={1.5} />
                      </span>
                      <span className="ny-rarity">{t.stage.rarity[o.rarity]}</span>
                      <b className="ny-display">{lang === "ar" ? o.labelAr : o.labelEn}</b>
                      <span className="ny-loot-odds ny-num" dir="ltr">{o.percent}%</span>
                      <span className="ny-bar" aria-hidden>
                        <i style={{ "--p": Math.max(0.03, o.percent / 100) } as React.CSSProperties} />
                      </span>
                      <small>
                        {t.left} <bdi dir="ltr">{o.remaining}</bdi>
                      </small>
                    </div>
                  );
                })}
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
