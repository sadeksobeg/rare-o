"use client";

import { useMemo, useState, type CSSProperties } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, Copy, Truck, Wallet } from "lucide-react";
import { CouponCard, artFromCampaign } from "@/components/coupons/coupon-art";
import { Countdown } from "@/components/coupons/newyear/countdown";
import { TreasureChest, type ChestTheme } from "@/components/coupons/newyear/treasure-chest";
import { openChestAction, type ChestOutcome } from "@/app/lab/actions";
import { knock, playPrize } from "@/components/coupons/newyear/oud-strings";

export type StageDrop = {
  slug: string;
  title: string;
  story: string;
  startsAt: string;
  endsAt: string;
  state: "live" | "upcoming" | "ended" | "soldout";
  remaining: number;
};

export type StageProduct = {
  slug: string;
  name: string;
  price: number;
  compareAt: number | null;
  currency: string;
  image: string | null;
};

export type StageCopy = {
  phoneLabel: string;
  phonePlaceholder: string;
  phoneGo: string;
  phoneBad: string;
  pick: string;
  chest: string;
  opening: string;
  again: string;
  copy: string;
  copied: string;
  wallet: string;
  use: string;
  upcoming: string;
  ended: string;
  soldout: string;
  units: [string, string, string, string];
  rarity: Record<"common" | "rare" | "epic" | "legendary", string>;
  errors: Record<"NO_DROP" | "NOT_LIVE" | "SOLD_OUT" | "PHONE" | "BUSY" | "RATE" | "HIDDEN", string>;
  remaining: string;
  privacy: string;
  chests: [string, string, string];
  teaser: string;
  valueTitle: string;
  valueSub: string;
  after: string;
  freeShip: string;
  minNote: string;
  saleNote: string;
  shop: string;
  validUntil: string;
};

const THEMES: ChestTheme[] = ["shamsiya", "pearl", "cedar"];

function Burst() {
  const bits = useMemo(
    () =>
      Array.from({ length: 34 }, (_, i) => {
        const a = (Math.PI * 2 * i) / 34;
        const r = 110 + Math.random() * 150;
        return { dx: `${Math.cos(a) * r}px`, dy: `${Math.sin(a) * r - 80}px`, delay: `${Math.random() * 0.2}s`, star: i % 3 === 0 };
      }),
    []
  );
  return (
    <span className="ny-burst" aria-hidden>
      {bits.map((b, i) => (
        <i key={i} className={b.star ? "is-star" : ""} style={{ "--dx": b.dx, "--dy": b.dy, animationDelay: b.delay } as CSSProperties} />
      ))}
    </span>
  );
}

type Prize = Extract<ChestOutcome, { ok: true }>;

/** What the prize means on a real piece: the price after it, or why it does not apply. */
function priceAfter(prize: Prize, p: StageProduct): { now: number; off: number } | { note: "min" | "sale" | "ship" } {
  const c = prize.campaign;
  if (c.excludeSale && p.compareAt != null && p.compareAt > p.price) return { note: "sale" };
  if (c.minSubtotal != null && p.price < c.minSubtotal) return { note: "min" };
  if (c.type === "free_shipping") return { note: "ship" };
  let off = c.type === "percent" ? (p.price * c.value) / 100 : c.value;
  if (c.maxDiscount != null) off = Math.min(off, c.maxDiscount);
  off = Math.min(off, p.price);
  return { now: Math.round((p.price - off) * 100) / 100, off: Math.round(off * 100) / 100 };
}

export function ChestStage({
  drop,
  copy,
  lang,
  origin,
  products,
  shopHref,
}: {
  drop: StageDrop | null;
  copy: StageCopy;
  lang: "ar" | "en";
  origin: string;
  products: StageProduct[];
  shopHref: string;
}) {
  const [phone, setPhone] = useState("");
  const [phase, setPhase] = useState<"phone" | "ready" | "busy" | "open">("phone");
  const [picked, setPicked] = useState<number | null>(null);
  const [result, setResult] = useState<Prize | null>(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const live = drop?.state === "live";
  const money = (n: number, cur: string) =>
    new Intl.NumberFormat("en-US", { style: "currency", currency: cur, maximumFractionDigits: 0 }).format(n);

  async function open(i: number) {
    if (!drop || phase !== "ready") return;
    setPicked(i);
    setPhase("busy");
    setError("");
    knock();
    const [r] = await Promise.all([openChestAction(drop.slug, phone), new Promise((res) => setTimeout(res, 1600))]);
    if (!r.ok) {
      setError(copy.errors[r.reason]);
      setPhase(r.reason === "PHONE" ? "phone" : "ready");
      setPicked(null);
      return;
    }
    setPhase("open");
    playPrize(r.rarity);
    window.dispatchEvent(new CustomEvent("ro:fireworks", { detail: { n: r.rarity === "legendary" ? 10 : r.rarity === "epic" ? 6 : 3 } }));
    setTimeout(() => {
      setResult(r);
      setTimeout(() => document.getElementById("ny-prize")?.scrollIntoView({ behavior: "smooth", block: "center" }), 120);
    }, 900);
  }

  const art = result
    ? artFromCampaign({ ...result.campaign, endsAt: result.campaign.endsAt ? new Date(result.campaign.endsAt) : null }, { code: result.code }, lang, origin)
    : null;
  const Arrow = lang === "ar" ? ArrowLeft : ArrowRight;

  return (
    <div className="ny-stage">
      {!drop ? (
        <p className="ny-note">{copy.ended}</p>
      ) : (
        <>
          <div className="ny-stage-head">
            <h3 className="ny-display">{drop.title}</h3>
            <p className="ny-sub">{drop.story}</p>
            {live ? (
              <p className="ny-left">
                <span className="ny-live-dot" aria-hidden />
                {copy.remaining} <bdi dir="ltr" className="ny-num">{drop.remaining}</bdi>
              </p>
            ) : null}
          </div>

          {drop.state === "upcoming" ? (
            <>
              <p className="ny-note">{copy.upcoming}</p>
              <Countdown to={drop.startsAt} labels={copy.units} doneText="✦" />
            </>
          ) : drop.state !== "live" ? (
            <p className="ny-err">{drop.state === "soldout" ? copy.soldout : copy.ended}</p>
          ) : phase === "phone" ? (
            <form
              className="mt-7"
              onSubmit={(e) => {
                e.preventDefault();
                if (phone.replace(/\D/g, "").length < 8) {
                  setError(copy.phoneBad);
                  return;
                }
                setError("");
                setPhase("ready");
              }}
            >
              <label htmlFor="ny-phone" className="sr-only">{copy.phoneLabel}</label>
              <div className="ny-phone">
                <input id="ny-phone" type="tel" inputMode="tel" autoComplete="tel" dir="ltr" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder={copy.phonePlaceholder} />
                <button>{copy.phoneGo}</button>
              </div>
              <p className="ny-note">{copy.privacy}</p>
            </form>
          ) : (
            <p className="ny-pick" aria-live="polite">
              {phase === "busy" ? copy.opening : phase === "ready" ? copy.pick : result?.again ? copy.again : ""}
            </p>
          )}

          {error ? <p className="ny-err" role="alert">{error}</p> : null}

          <div className={`ny-chests ${phase === "ready" ? "is-ready" : ""} ${phase === "busy" || phase === "open" ? "is-busy" : ""} ${result ? `r-${result.rarity}` : ""}`}>
            {THEMES.map((theme, i) => (
              <button
                key={theme}
                type="button"
                className={`ny-chest ${picked === i ? "is-picked" : ""} ${picked === i && phase === "busy" ? "is-shaking" : ""} ${picked === i && phase === "open" ? "is-open" : ""}`}
                disabled={phase !== "ready" || !live}
                onClick={() => open(i)}
                aria-label={copy.chests[i]}
              >
                <TreasureChest id={`ch${i}`} theme={theme} />
                {picked === i && phase === "open" ? <Burst /> : null}
                <span className="ny-chest-name ny-display">{copy.chests[i]}</span>
                <span className="ny-chest-tease">{copy.teaser}</span>
              </button>
            ))}
          </div>

          {result && art ? (
            <div id="ny-prize" className={`ny-reveal r-${result.rarity}`} role="status">
              <span className="ny-rarity">{copy.rarity[result.rarity]}</span>
              <h4 className="ny-display ny-prize-title">{lang === "ar" ? result.labelAr : result.labelEn}</h4>
              <div className="ny-prize-card">
                <CouponCard d={art} id="prize" />
              </div>
              <div className="ny-codebox">
                <code dir="ltr">{result.code}</code>
                <button
                  type="button"
                  className="ny-btn"
                  onClick={async () => {
                    await navigator.clipboard.writeText(result.code);
                    setCopied(true);
                  }}
                >
                  {copied ? <Check size={16} strokeWidth={1.5} aria-hidden /> : <Copy size={16} strokeWidth={1.5} aria-hidden />}
                  {copied ? copy.copied : copy.copy}
                </button>
              </div>
              {result.campaign.endsAt ? (
                <p className="ny-note">
                  {copy.validUntil}{" "}
                  {new Intl.DateTimeFormat(lang === "ar" ? "ar-SY-u-nu-latn" : "en-GB", { day: "numeric", month: "long", timeZone: "Asia/Damascus" }).format(new Date(result.campaign.endsAt))}
                </p>
              ) : null}

              {products.length ? (
                <div className="ny-value">
                  <h5 className="ny-display">{copy.valueTitle}</h5>
                  <p>{copy.valueSub}</p>
                  <ul>
                    {products.slice(0, 3).map((p) => {
                      const v = priceAfter(result, p);
                      return (
                        <li key={p.slug}>
                          <Link href={`/${lang}/product/${p.slug}`}>
                            <span className="ny-value-img">
                              {/* eslint-disable-next-line @next/next/no-img-element -- catalogue photo */}
                              {p.image ? <img src={p.image} alt="" loading="lazy" /> : null}
                            </span>
                            <b>{p.name}</b>
                            {"now" in v ? (
                              <span className="ny-value-price">
                                <s className="ny-num">{money(p.price, p.currency)}</s>
                                <em className="ny-num">{money(v.now, p.currency)}</em>
                                <small>
                                  {copy.after} <bdi dir="ltr">{money(v.off, p.currency)}</bdi>
                                </small>
                              </span>
                            ) : (
                              <span className="ny-value-price">
                                <em className="ny-num">{money(p.price, p.currency)}</em>
                                <small>
                                  {v.note === "ship" ? (
                                    <>
                                      <Truck size={14} strokeWidth={1.5} aria-hidden /> {copy.freeShip}
                                    </>
                                  ) : v.note === "sale" ? (
                                    copy.saleNote
                                  ) : (
                                    copy.minNote.replace("{min}", money(result.campaign.minSubtotal ?? 0, p.currency))
                                  )}
                                </small>
                              </span>
                            )}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ) : null}

              <div className="ny-reveal-cta">
                <Link href={shopHref} className="ny-cta">
                  {copy.shop}
                  <Arrow size={18} strokeWidth={1.5} aria-hidden />
                </Link>
                <Link href="/lab/wallet" className="ny-btn is-ghost">
                  <Wallet size={16} strokeWidth={1.5} aria-hidden />
                  {copy.wallet}
                </Link>
                <Link href={`/lab/c/${encodeURIComponent(result.code)}`} className="ny-btn is-ghost">
                  {copy.use}
                </Link>
              </div>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
