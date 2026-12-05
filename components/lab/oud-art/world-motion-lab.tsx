"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Grain } from "@/components/brand/grain";
import { Rings } from "@/components/brand/rings";
import { useWorldMotionFx } from "@/components/lab/oud-art/world-motion-fx";
import styles from "@/components/lab/oud-art/world-motion.module.css";

/** Locked H1 craft copy — lab-local kinetic hero. */
const HERO = {
  overline: "RARE OUD",
  headlineAr: ["عودٌ نادر،", "صُنع ليبقى"],
  headlineEn: ["A rare oud,", "made to last."],
  subAr:
    "قطع مختارة بعناية، تُصنع بيد حرفيّ وتُسلَّم بما يليق بها.",
  subEn:
    "Pieces chosen with care, shaped by hand, delivered with the respect they deserve.",
  scrollAr: "مرّر",
  scrollEn: "Scroll",
  /** Cinematic brand photography (project asset) */
  photo: "/brand/hero-oud-majestic.jpg",
  photoAltAr: "عود نادر على مسرح بصري سينمائي",
  photoAltEn: "A rare oud on a cinematic visual stage",
  logo: "/brand/mark-master.webp",
} as const;

const IDENTITY = {
  overlineAr: "الهوية",
  overlineEn: "Identity",
  titleAr: "أكثر من آلة",
  titleEn: "More than an instrument",
  statementAr:
    "المادة النادرة، اليد الدقيقة، والرنين الذي لا يُستعجل — هذه هي لغة RARE OUD قبل أي زخرفة.",
  statementEn:
    "Rare material, a precise hand, and resonance that is never rushed — that is the language of RARE OUD before any ornament.",
  quoteAr: "الحرفة تُرى في التفاصيل قبل أن تُسمع في النغمة.",
  quoteEn: "Craft is seen in the detail before it is heard in the note.",
  citeAr: "حرفة العود",
  citeEn: "Oud craft",
  photo: "/brand/editorial/hero-closeup.jpg",
  photoAltAr: "تفاصيل مقرّبة من وجه العود والوردة",
  photoAltEn: "Close craft detail of the oud face and rosette",
} as const;

const CRAFT = [
  {
    src: "/brand/editorial/hero-closeup.jpg",
    altAr: "لقطة مقرّبة من وجه العود",
    altEn: "Close view of the oud face",
    captionAr: "الوجه والوردة",
    captionEn: "Face and rosette",
    tall: true,
  },
  {
    src: "/brand/instruments/oud-neck-detail.jpg",
    altAr: "تفاصيل رقبة العود",
    altEn: "Oud neck detail",
    captionAr: "الرقبة",
    captionEn: "Neck",
    tall: false,
  },
  {
    src: "/brand/instruments/oud-handcraft.jpg",
    altAr: "عمل يدوي على العود",
    altEn: "Handcraft on the oud",
    captionAr: "اليد الصانعة",
    captionEn: "The maker’s hand",
    tall: false,
  },
] as const;

const COLLECTION = [
  {
    src: "/brand/instruments/oud-atelier-light.jpg",
    titleAr: "ضوء الأتيليه",
    titleEn: "Atelier light",
    bodyAr: "صورة ظلية واضحة، خشب ظاهر، دون مسرحة مفرطة.",
    bodyEn: "A clear silhouette and honest wood — without theatrical staging.",
  },
  {
    src: "/brand/editorial/oud-heritage.jpg",
    titleAr: "إرث المادة",
    titleEn: "Material heritage",
    bodyAr: "الملمس والحبة يرويان القصة قبل أي شعار.",
    bodyEn: "Grain and texture tell the story before any mark.",
  },
  {
    src: "/brand/instruments/oud-workshop.jpg",
    titleAr: "ورشة الصنعة",
    titleEn: "The workshop",
    bodyAr: "مكان العمل يسبق العرض — صدقية الصانع لا الديكور.",
    bodyEn: "The workshop precedes the showcase — maker truth over décor.",
  },
] as const;

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return reduced;
}

export function WorldMotionLab({ locale }: { locale: "ar" | "en" }) {
  const rootRef = useRef<HTMLElement>(null);
  const reducedMotion = usePrefersReducedMotion();
  useWorldMotionFx(rootRef, reducedMotion);
  const ar = locale === "ar";
  const headline = ar ? HERO.headlineAr : HERO.headlineEn;

  return (
    <article
      ref={rootRef}
      className={styles.root}
      data-lab="world-in-motion"
      dir={ar ? "rtl" : "ltr"}
    >
      <span className={styles.badge}>
        {ar ? "مختبر بصري مستقل" : "Independent visual lab"}
      </span>

      {/* 01 — Hero: cinematic photo + kinetic brand mark */}
      <section className={`${styles.section} ${styles.hero}`} aria-labelledby="lab-hero-title">
        <div className={styles.heroPhoto}>
          <Image
            src={HERO.photo}
            alt={ar ? HERO.photoAltAr : HERO.photoAltEn}
            fill
            priority
            sizes="100vw"
            className={styles.heroPhotoImg}
          />
        </div>
        <div className={styles.heroScrim} aria-hidden />
        <div className={styles.heroGrain} aria-hidden>
          <Grain opacity={0.07} patternId="lab-hero-grain" />
        </div>
        <div className={`${styles.sectionInner} ${styles.heroGrid}`}>
          <div className={styles.heroCopy}>
            <p className={styles.overline}>{HERO.overline}</p>
            <h1
              id="lab-hero-title"
              className={`${styles.headline} ${ar ? styles.headlineAr : ""}`}
            >
              {headline.map((line) => (
                <span key={line} className={styles.headlineLine}>
                  <span className={styles.headlineLineInner}>{line}</span>
                </span>
              ))}
            </h1>
            <p className={styles.subline}>{ar ? HERO.subAr : HERO.subEn}</p>
            <div className={styles.axisCue}>
              <span className={styles.axisLine} aria-hidden />
              <span className={styles.axisLabel}>
                {ar ? HERO.scrollAr : HERO.scrollEn}
              </span>
            </div>
          </div>
          <div
            className={styles.heroLogoStage}
            data-lab-logo-stage
            aria-label={ar ? "شعار RARE OUD" : "RARE OUD mark"}
          >
            <div className={styles.heroLogoAura} aria-hidden />
            <div className={styles.heroRings} data-lab-logo-rings aria-hidden>
              <Rings amberRingIndex={4} />
            </div>
            <div className={styles.heroLogoFloat} data-lab-logo-float>
              <div className={styles.heroLogo} data-lab-logo>
                <Image
                  src={HERO.logo}
                  alt="RARE OUD"
                  width={640}
                  height={640}
                  priority
                  className={styles.heroLogoImg}
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 02 — Identity: EditorialSplit */}
      <section
        className={`${styles.section} ${styles.identity}`}
        aria-labelledby="lab-identity-title"
      >
        <div className={`${styles.sectionInner} ${styles.identitySplit}`}>
          <figure className={styles.identityVisual}>
            <Image
              src={IDENTITY.photo}
              alt={ar ? IDENTITY.photoAltAr : IDENTITY.photoAltEn}
              fill
              sizes="(max-width: 900px) 100vw, 48vw"
              className={styles.identityVisualImg}
            />
          </figure>
          <div className={styles.identityCopy}>
            <p className={`${styles.kicker} ${styles.identityOverline}`}>
              {ar ? IDENTITY.overlineAr : IDENTITY.overlineEn}
            </p>
            <h2
              id="lab-identity-title"
              className={`${styles.identityTitle} ${ar ? styles.identityTitleAr : ""}`}
            >
              {ar ? IDENTITY.titleAr : IDENTITY.titleEn}
            </h2>
            <p className={styles.identityStatement}>
              {ar ? IDENTITY.statementAr : IDENTITY.statementEn}
            </p>
            <div className={styles.identityAxis} aria-hidden />
            <blockquote
              className={`${styles.pullQuote} ${ar ? styles.pullQuoteAr : ""}`}
            >
              {ar ? IDENTITY.quoteAr : IDENTITY.quoteEn}
              <cite className={styles.pullCite}>
                {ar ? IDENTITY.citeAr : IDENTITY.citeEn}
              </cite>
            </blockquote>
          </div>
        </div>
      </section>

      {/* 03–05 retained quietly for scroll depth — not restyled as motion theatre */}
      <section className={`${styles.section} ${styles.lower}`} aria-labelledby="lab-craft-title">
        <div className={styles.sectionInner}>
          <p className={styles.kicker}>03</p>
          <h2
            id="lab-craft-title"
            className={`${styles.lowerTitle} ${ar ? styles.lowerTitleAr : ""}`}
          >
            {ar ? "التفاصيل تهمّ" : "The details matter"}
          </h2>
          <div className={styles.craftGrid}>
            {CRAFT.map((item) => (
              <figure
                key={item.src}
                className={`${styles.craftCard} ${item.tall ? styles.craftCardTall : ""}`}
              >
                <Image
                  src={item.src}
                  alt={ar ? item.altAr : item.altEn}
                  fill
                  sizes="(max-width: 900px) 100vw, 45vw"
                  style={{ objectFit: "cover" }}
                  loading="lazy"
                />
                <figcaption className={styles.craftCardCaption}>
                  {ar ? item.captionAr : item.captionEn}
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      <section className={`${styles.section} ${styles.lower}`} aria-labelledby="lab-collection-title">
        <div className={styles.sectionInner}>
          <p className={styles.kicker}>04</p>
          <h2
            id="lab-collection-title"
            className={`${styles.lowerTitle} ${ar ? styles.lowerTitleAr : ""}`}
          >
            {ar ? "أجسام الصوت" : "Objects of sound"}
          </h2>
          <div className={styles.collectionStack}>
            {COLLECTION.map((item, i) => (
              <div
                key={item.src}
                className={`${styles.collectionRow} ${i % 2 === 1 ? styles.collectionRowAlt : ""}`}
              >
                <figure className={styles.collectionVisual}>
                  <Image
                    src={item.src}
                    alt={ar ? item.titleAr : item.titleEn}
                    fill
                    sizes="(max-width: 900px) 100vw, 55vw"
                    style={{ objectFit: "cover" }}
                    loading="lazy"
                  />
                </figure>
                <div className={styles.collectionMeta}>
                  <h3 className={ar ? styles.lowerTitleAr : undefined}>
                    {ar ? item.titleAr : item.titleEn}
                  </h3>
                  <p>{ar ? item.bodyAr : item.bodyEn}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section
        className={`${styles.section} ${styles.lower} ${styles.discover}`}
        aria-labelledby="lab-discover-title"
      >
        <div className={styles.sectionInner}>
          <p className={styles.kicker}>05</p>
          <h2
            id="lab-discover-title"
            className={`${styles.lowerTitle} ${ar ? styles.lowerTitleAr : ""}`}
          >
            RARE OUD
          </h2>
          <p className={styles.discoverLede}>
            {ar
              ? "من المختبر إلى الكتالوج — استكشف القطع المعتمدة."
              : "From the laboratory to the catalog — explore the curated pieces."}
          </p>
          <Link href="/catalog" className={styles.cta}>
            {ar ? "اكتشف الكتالوج" : "Discover the catalog"}
          </Link>
        </div>
      </section>
    </article>
  );
}
