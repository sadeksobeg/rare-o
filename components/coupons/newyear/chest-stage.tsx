"use client";

import { useMemo, useState, type CSSProperties } from "react";
import Link from "next/link";
import { Check, Copy, Wallet } from "lucide-react";
import { CouponCard, artFromCampaign } from "@/components/coupons/coupon-art";
import { Countdown } from "@/components/coupons/newyear/countdown";
import { openChestAction, type ChestOutcome } from "@/app/lab/actions";
import { starPath } from "@/components/coupons/coupon-art";

export type StageDrop = {
  slug: string;
  title: string;
  story: string;
  startsAt: string;
  endsAt: string;
  state: "live" | "upcoming" | "ended" | "soldout";
  remaining: number;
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
};

function Chest({ id }: { id: string }) {
  const lacquer = `${id}-lq`;
  return (
    <svg viewBox="0 0 240 230" aria-hidden>
      <defs>
        <linearGradient id={lacquer} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: "var(--plum-700)" }} />
          <stop offset="1" style={{ stopColor: "var(--ink-900)" }} />
        </linearGradient>
        <linearGradient id={`${id}-beam`} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" style={{ stopColor: "var(--r-glow, var(--plum-200))", stopOpacity: 0.95 }} />
          <stop offset="1" style={{ stopColor: "var(--r-main, var(--plum-300))", stopOpacity: 0 }} />
        </linearGradient>
        <pattern id={`${id}-inlay`} width="20" height="20" patternUnits="userSpaceOnUse">
          <path d={starPath(10, 10, 4.2)} style={{ fill: "var(--sand-200)" }} opacity="0.55" />
        </pattern>
      </defs>
      <ellipse cx="120" cy="214" rx="92" ry="10" style={{ fill: "var(--ink-950)" }} opacity="0.6" />
      <g className="ny-float">
        <g className="ny-beams">
          {[-56, -30, -10, 10, 30, 56].map((a) => (
            <path key={a} d="M120 110 L108 -40 L132 -40 Z" fill={`url(#${id}-beam)`} transform={`rotate(${a} 120 110)`} />
          ))}
          <circle cx="120" cy="104" r="34" style={{ fill: "var(--r-glow, var(--plum-200))" }} opacity="0.55" />
        </g>
        <g className="ny-body">
          <rect x="30" y="108" width="180" height="98" rx="12" fill={`url(#${lacquer})`} />
          <rect x="30" y="108" width="180" height="98" rx="12" fill="none" style={{ stroke: "var(--amber-400)" }} strokeWidth="1.2" opacity="0.7" />
          <rect x="48" y="124" width="144" height="66" rx="8" fill={`url(#${id}-inlay)`} style={{ stroke: "var(--amber-400)" }} strokeWidth="1" />
          {[
            "M30 130V120Q30 108 42 108H52",
            "M210 130V120Q210 108 198 108H188",
            "M30 184V194Q30 206 42 206H52",
            "M210 184V194Q210 206 198 206H188",
          ].map((d) => (
            <path key={d} d={d} fill="none" style={{ stroke: "var(--amber-400)" }} strokeWidth="5" strokeLinecap="round" />
          ))}
          <path d={starPath(120, 132, 17)} style={{ fill: "var(--amber-400)" }} />
          <path d={starPath(120, 132, 10)} style={{ fill: "var(--plum-800)" }} />
          <path d="M120 127a3 3 0 0 1 1.6 5.5l1.4 6h-6l1.4-6A3 3 0 0 1 120 127z" style={{ fill: "var(--amber-400)" }} />
        </g>
        <line className="ny-seam" x1="36" y1="109" x2="204" y2="109" style={{ stroke: "var(--r-glow, var(--plum-200))" }} strokeWidth="3" strokeLinecap="round" />
        <g className="ny-lid">
          <path d="M28 112V92Q28 50 120 44Q212 50 212 92V112Z" fill={`url(#${lacquer})`} />
          <path d="M28 112V92Q28 50 120 44Q212 50 212 92V112Z" fill="none" style={{ stroke: "var(--amber-400)" }} strokeWidth="1.2" opacity="0.8" />
          <path d="M64 112V78Q64 58 84 52" fill="none" style={{ stroke: "var(--amber-400)" }} strokeWidth="6" strokeLinecap="round" />
          <path d="M176 112V78Q176 58 156 52" fill="none" style={{ stroke: "var(--amber-400)" }} strokeWidth="6" strokeLinecap="round" />
          <path d="M28 106H212" style={{ stroke: "var(--amber-400)" }} strokeWidth="3" />
          <path d={starPath(120, 74, 11)} style={{ fill: "var(--sand-200)" }} opacity="0.85" />
        </g>
      </g>
    </svg>
  );
}

function Burst() {
  const bits = useMemo(
    () =>
      Array.from({ length: 28 }, (_, i) => {
        const a = (Math.PI * 2 * i) / 28;
        const r = 120 + Math.random() * 120;
        return { dx: `${Math.cos(a) * r}px`, dy: `${Math.sin(a) * r - 60}px`, delay: `${Math.random() * 0.15}s` };
      }),
    []
  );
  return (
    <span className="ny-burst" aria-hidden>
      {bits.map((b, i) => (
        <i key={i} style={{ "--dx": b.dx, "--dy": b.dy, animationDelay: b.delay } as CSSProperties} />
      ))}
    </span>
  );
}

type Phase = "phone" | "ready" | "busy" | "open";

export function ChestStage({ drop, copy, lang, origin }: { drop: StageDrop | null; copy: StageCopy; lang: "ar" | "en"; origin: string }) {
  const [phone, setPhone] = useState("");
  const [phase, setPhase] = useState<Phase>("phone");
  const [picked, setPicked] = useState<number | null>(null);
  const [result, setResult] = useState<Extract<ChestOutcome, { ok: true }> | null>(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const live = drop?.state === "live";

  async function open(i: number) {
    if (!drop || phase !== "ready") return;
    setPicked(i);
    setPhase("busy");
    setError("");
    const [r] = await Promise.all([openChestAction(drop.slug, phone), new Promise((res) => setTimeout(res, 1500))]);
    if (!r.ok) {
      setError(copy.errors[r.reason]);
      setPhase(r.reason === "PHONE" ? "phone" : "ready");
      setPicked(null);
      return;
    }
    setPhase("open");
    window.dispatchEvent(new CustomEvent("ro:fireworks", { detail: { n: r.rarity === "legendary" ? 9 : r.rarity === "epic" ? 6 : 3 } }));
    setTimeout(() => setResult(r), 650);
  }

  const art = result
    ? artFromCampaign(
        { ...result.campaign, endsAt: result.campaign.endsAt ? new Date(result.campaign.endsAt) : null },
        { code: result.code },
        lang,
        origin
      )
    : null;

  return (
    <div className="ny-glass ny-stage">
      {!drop ? (
        <p className="ny-note">{copy.ended}</p>
      ) : (
        <>
          <div className="text-center">
            <h3 className="ny-display text-3xl">{drop.title}</h3>
            <p className="ny-sub">{drop.story}</p>
            {live ? (
              <p className="ny-note">
                {copy.remaining} <bdi dir="ltr" className="ny-num text-lg">{drop.remaining}</bdi>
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
              className="mt-8"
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
            <p className="ny-note text-base" aria-live="polite">
              {phase === "busy" ? copy.opening : phase === "ready" ? copy.pick : result?.again ? copy.again : ""}
            </p>
          )}

          {error ? <p className="ny-err" role="alert">{error}</p> : null}

          <div className={`ny-chests ${phase === "ready" ? "is-ready" : ""} ${phase === "busy" || phase === "open" ? "is-busy" : ""} ${result ? `r-${result.rarity}` : ""}`}>
            {[0, 1, 2].map((i) => (
              <button
                key={i}
                type="button"
                className={`ny-chest ${picked === i ? "is-picked" : ""} ${picked === i && phase === "busy" ? "is-shaking" : ""} ${picked === i && phase === "open" ? "is-open" : ""}`}
                disabled={phase !== "ready" || !live}
                onClick={() => open(i)}
                aria-label={`${copy.chest} ${i + 1}`}
              >
                <Chest id={`chest-${i}`} />
                {picked === i && phase === "open" ? <Burst /> : null}
                <span className="ny-label">
                  {copy.chest} <bdi dir="ltr" className="ny-num">{["I", "II", "III"][i]}</bdi>
                </span>
              </button>
            ))}
          </div>

          {result && art ? (
            <div className={`ny-reveal r-${result.rarity}`} role="status">
              <span className="ny-rarity">{copy.rarity[result.rarity]}</span>
              <h4 className="ny-display mt-3 text-4xl">{lang === "ar" ? result.labelAr : result.labelEn}</h4>
              <CouponCard d={art} id="prize" />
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
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                <Link href="/lab/wallet" className="ny-btn is-ghost">
                  <Wallet size={16} strokeWidth={1.5} aria-hidden />
                  {copy.wallet}
                </Link>
                <Link href={`/lab/c/${encodeURIComponent(result.code)}`} className="ny-btn">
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
