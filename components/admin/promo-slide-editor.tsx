"use client";

import { useActionState, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ImagePlus, Monitor, Smartphone, Trash2 } from "lucide-react";
import { deletePromoBandAction, upsertPromoBandAction, type ActionResult } from "@/app/actions";
import { PromoCarousel, type PromoCarouselLabels } from "@/components/promo/promo-carousel";
import type { PromoAdminCopy } from "@/lib/promos/admin-copy";
import { useUnsavedGuard } from "@/lib/ui/use-unsaved-guard";

export type PromoSlideValues = {
  id?: string;
  slug?: string;
  titleAr?: string;
  titleEn?: string;
  bodyAr?: string;
  bodyEn?: string;
  eyebrowAr?: string;
  eyebrowEn?: string;
  ctaLabelAr?: string;
  ctaLabelEn?: string;
  href?: string;
  tone?: string;
  theme?: string;
  layout?: string;
  audience?: string;
  imagePath?: string | null;
  sortOrder?: number;
  status?: string;
  startsAt?: string | null;
  endsAt?: string | null;
  countdown?: boolean;
};

const THEMES = ["", "christmas", "ramadan", "eid", "newyear", "blackfriday", "winter", "launch"] as const;
const LAYOUTS = ["split", "full", "center"] as const;
const TONES = ["ink", "plum", "sand"] as const;
const AUDIENCES = ["public", "trader", "both"] as const;

function local(iso: string | null | undefined) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

/**
 * The preview frame. "Desktop" lays the slide out at a real desktop width
 * (1280 px) and scales it to fit, so it is exactly what the store shows;
 * "Phone" is a real 375 px frame.
 */
function Stage({ device, lang, children }: { device: "desk" | "phone"; lang: "ar" | "en"; children: React.ReactNode }) {
  const outer = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState({ k: 1, h: 0 });
  const W = device === "desk" ? 1280 : 375;
  useEffect(() => {
    const o = outer.current;
    const i = inner.current;
    if (!o || !i) return;
    const measure = () => {
      const k = Math.min(1, o.clientWidth / W);
      setFit({ k, h: i.offsetHeight * k });
    };
    const ro = new ResizeObserver(measure);
    ro.observe(o);
    ro.observe(i);
    measure();
    return () => ro.disconnect();
  }, [W]);
  return (
    <div ref={outer} className="rad-pse__stage" data-device={device} style={{ height: fit.h || undefined }}>
      <div
        ref={inner}
        dir={lang === "ar" ? "rtl" : "ltr"}
        lang={lang}
        style={{
          width: W,
          transform: `scale(${fit.k})`,
          transformOrigin: lang === "ar" ? "top right" : "top left",
          marginInlineStart: device === "phone" ? `max(0px, calc((100% - ${W * fit.k}px) / 2))` : undefined,
        }}
      >
        {children}
      </div>
    </div>
  );
}

/**
 * The slide editor: every field on one side, the slide itself on the other,
 * redrawn as it is typed — in either language, on a desktop or a phone frame.
 */
export function PromoSlideEditor({
  slide,
  c,
  labels,
  uiLocale,
}: {
  slide?: PromoSlideValues;
  c: PromoAdminCopy;
  /** carousel words for both preview languages */
  labels: { ar: PromoCarouselLabels; en: PromoCarouselLabels };
  uiLocale: "ar" | "en";
}) {
  const [state, action, pending] = useActionState<ActionResult | null, FormData>(upsertPromoBandAction, null);
  const [v, setV] = useState<Required<Omit<PromoSlideValues, "id" | "sortOrder">>>({
    slug: slide?.slug ?? `slide-${Date.now().toString(36)}`,
    titleAr: slide?.titleAr ?? "",
    titleEn: slide?.titleEn ?? "",
    bodyAr: slide?.bodyAr ?? "",
    bodyEn: slide?.bodyEn ?? "",
    eyebrowAr: slide?.eyebrowAr ?? "",
    eyebrowEn: slide?.eyebrowEn ?? "",
    ctaLabelAr: slide?.ctaLabelAr ?? "",
    ctaLabelEn: slide?.ctaLabelEn ?? "",
    href: slide?.href ?? "/catalog",
    tone: slide?.tone ?? "ink",
    theme: slide?.theme ?? "",
    layout: slide?.layout ?? "split",
    audience: slide?.audience ?? "public",
    imagePath: slide?.imagePath ?? null,
    status: slide?.status ?? "draft",
    startsAt: local(slide?.startsAt),
    endsAt: local(slide?.endsAt),
    countdown: slide?.countdown ?? false,
  });
  const [file, setFile] = useState<string | null>(null);
  const [lang, setLang] = useState<"ar" | "en">(uiLocale);
  const [device, setDevice] = useState<"desk" | "phone">("desk");
  const [dirty, setDirty] = useState(false);
  useUnsavedGuard(dirty && !pending);
  useEffect(() => () => {
    if (file) URL.revokeObjectURL(file);
  }, [file]);

  const set = <K extends keyof typeof v>(k: K, val: (typeof v)[K]) => {
    setV((s) => ({ ...s, [k]: val }));
    setDirty(true);
  };
  const pick = (a: string, e: string) => (lang === "ar" ? a || e : e || a);
  const preview = useMemo(
    () => [
      {
        id: "preview",
        title: pick(v.titleAr, v.titleEn) || (lang === "ar" ? "عنوان الشريحة" : "Slide title"),
        body: pick(v.bodyAr, v.bodyEn),
        eyebrow: pick(v.eyebrowAr, v.eyebrowEn),
        cta: pick(v.ctaLabelAr, v.ctaLabelEn),
        href: v.href,
        image: file ?? v.imagePath,
        tone: v.tone,
        theme: v.theme,
        layout: v.layout,
        endsAt: v.endsAt ? new Date(v.endsAt).toISOString() : null,
        countdown: v.countdown,
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps -- pick reads lang and v
    [v, file, lang]
  );
  const quick =
    v.audience === "trader"
      ? ["/trader/offers", "/trader/wholesale", "/trader/deals", "/trader/brokerage"]
      : ["/catalog", "/offers", "/shipping", "/request"];

  return (
    <form action={action} className="rad-pse" onSubmit={() => setDirty(false)}>
      <input type="hidden" name="id" value={slide?.id ?? ""} />
      <input type="hidden" name="slug" value={v.slug} />
      <input type="hidden" name="sortOrder" value={slide?.sortOrder ?? 0} />
      <input type="hidden" name="imagePath" value={v.imagePath ?? ""} />

      <div className="rad-pse__fields">
        <fieldset className="rad-pse__sec">
          <legend>{c.secWho}</legend>
          <div className="rad-pse__seg" role="radiogroup" aria-label={c.fAudience}>
            {AUDIENCES.map((a) => (
              <label key={a} data-on={v.audience === a || undefined}>
                <input type="radio" name="audience" value={a} checked={v.audience === a} onChange={() => set("audience", a)} />
                {c.audience[a]}
              </label>
            ))}
          </div>
          <div className="rad-pse__row">
            <label className="rad-pse__f">
              <span>{c.fStarts}</span>
              <input type="datetime-local" name="startsAt" value={v.startsAt ?? ""} onChange={(e) => set("startsAt", e.target.value)} dir="ltr" />
            </label>
            <label className="rad-pse__f">
              <span>{c.fEnds}</span>
              <input type="datetime-local" name="endsAt" value={v.endsAt ?? ""} onChange={(e) => set("endsAt", e.target.value)} dir="ltr" />
            </label>
          </div>
          <label className="rad-pse__check">
            <input type="checkbox" name="countdown" checked={v.countdown} onChange={(e) => set("countdown", e.target.checked)} />
            <span>
              {c.fCountdown}
              {v.countdown && !v.endsAt ? <small> · {c.fCountdownNeedsEnd}</small> : null}
            </span>
          </label>
          <div className="rad-pse__seg" role="radiogroup" aria-label={c.fStatus}>
            {(["draft", "published"] as const).map((s) => (
              <label key={s} data-on={v.status === s || undefined} data-tone={s}>
                <input type="radio" name="status" value={s} checked={v.status === s} onChange={() => set("status", s)} />
                {s === "draft" ? c.statusDraft : c.statusPublished}
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="rad-pse__sec">
          <legend>{c.secLook}</legend>
          <span className="rad-pse__lab">{c.fTheme}</span>
          <div className="rad-pse__themes" role="radiogroup" aria-label={c.fTheme}>
            {THEMES.map((t) => (
              <label key={t || "none"} data-on={v.theme === t || undefined}>
                <input type="radio" name="theme" value={t} checked={v.theme === t} onChange={() => set("theme", t)} />
                <i className={`pc-t-${t || `tone-${v.tone}`}`} aria-hidden />
                {c.themes[t]}
              </label>
            ))}
          </div>
          {!v.theme ? (
            <>
              <span className="rad-pse__lab">{c.fTone}</span>
              <div className="rad-pse__seg" role="radiogroup" aria-label={c.fTone}>
                {TONES.map((t) => (
                  <label key={t} data-on={v.tone === t || undefined}>
                    <input type="radio" name="tone" value={t} checked={v.tone === t} onChange={() => set("tone", t)} />
                    {c.tones[t]}
                  </label>
                ))}
              </div>
            </>
          ) : (
            <input type="hidden" name="tone" value={v.tone} />
          )}
          <span className="rad-pse__lab">{c.fLayout}</span>
          <div className="rad-pse__seg" role="radiogroup" aria-label={c.fLayout}>
            {LAYOUTS.map((l) => (
              <label key={l} data-on={v.layout === l || undefined}>
                <input type="radio" name="layout" value={l} checked={v.layout === l} onChange={() => set("layout", l)} />
                {c.layouts[l]}
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="rad-pse__sec">
          <legend>{c.secPicture}</legend>
          <div className="rad-pse__pic">
            {file || v.imagePath ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={file ?? v.imagePath ?? ""} alt="" />
            ) : (
              <span aria-hidden>
                <ImagePlus width={22} height={22} strokeWidth={1.5} />
              </span>
            )}
            <div>
              <label className="rad-btn rad-gh rad-pse__file">
                <ImagePlus width={16} height={16} strokeWidth={1.5} aria-hidden />
                {c.fImage}
                <input
                  type="file"
                  name="imageFile"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (file) URL.revokeObjectURL(file);
                    setFile(f ? URL.createObjectURL(f) : null);
                    setDirty(true);
                  }}
                />
              </label>
              {file || v.imagePath ? (
                <button
                  type="button"
                  className="rad-pse__link"
                  onClick={() => {
                    setFile(null);
                    set("imagePath", null);
                    const input = document.querySelector<HTMLInputElement>('.rad-pse input[name="imageFile"]');
                    if (input) input.value = "";
                  }}
                >
                  {c.fImageRemove}
                </button>
              ) : null}
              <small>{c.fImageHint}</small>
            </div>
          </div>
        </fieldset>

        <fieldset className="rad-pse__sec">
          <legend>{c.secWords}</legend>
          {(
            [
              ["eyebrow", c.fEyebrow, 80, false],
              ["title", c.fTitle, 200, false],
              ["body", c.fBody, 2000, true],
            ] as const
          ).map(([k, lab, max, long]) => (
            <div key={k} className="rad-pse__row">
              {(["Ar", "En"] as const).map((L) => {
                const name = `${k}${L}` as "eyebrowAr" | "eyebrowEn" | "titleAr" | "titleEn" | "bodyAr" | "bodyEn";
                const props = {
                  name,
                  value: v[name],
                  maxLength: max,
                  dir: L === "Ar" ? "rtl" : "ltr",
                  onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => set(name, e.target.value),
                  onFocus: () => setLang(L === "Ar" ? "ar" : "en"),
                };
                return (
                  <label key={L} className="rad-pse__f">
                    <span>
                      {lab} · {L === "Ar" ? c.ar : c.en}
                    </span>
                    {long ? <textarea rows={3} {...props} /> : <input type="text" {...props} />}
                  </label>
                );
              })}
            </div>
          ))}
        </fieldset>

        <fieldset className="rad-pse__sec">
          <legend>{c.secLink}</legend>
          <div className="rad-pse__row">
            {(["Ar", "En"] as const).map((L) => (
              <label key={L} className="rad-pse__f">
                <span>
                  {c.fCta} · {L === "Ar" ? c.ar : c.en}
                </span>
                <input
                  type="text"
                  name={`ctaLabel${L}`}
                  value={L === "Ar" ? v.ctaLabelAr : v.ctaLabelEn}
                  maxLength={80}
                  dir={L === "Ar" ? "rtl" : "ltr"}
                  onFocus={() => setLang(L === "Ar" ? "ar" : "en")}
                  onChange={(e) => set(L === "Ar" ? "ctaLabelAr" : "ctaLabelEn", e.target.value)}
                />
              </label>
            ))}
          </div>
          <label className="rad-pse__f">
            <span>{c.fHref}</span>
            <input type="text" name="href" value={v.href} onChange={(e) => set("href", e.target.value)} dir="ltr" required pattern={String.raw`/[a-zA-Z0-9_\/\-]*`} />
            <small>{c.fHrefHint}</small>
          </label>
          <div className="rad-pse__quick" aria-label={c.quick}>
            {quick.map((q) => (
              <button key={q} type="button" data-on={v.href === q || undefined} onClick={() => set("href", q)}>
                <bdi dir="ltr">{q}</bdi>
              </button>
            ))}
          </div>
        </fieldset>

        {state && !state.ok ? (
          <p className="rad-pse__err" role="alert">
            {state.error}
          </p>
        ) : null}
        <div className="rad-pse__actions">
          <button type="submit" className="rad-btn rad-pri" disabled={pending}>
            {pending ? c.saving : c.save}
          </button>
          <Link href="/admin/offers/carousel" className="rad-btn rad-gh" prefetch={false}>
            {c.back}
          </Link>
          {slide?.id ? (
            <button
              type="submit"
              formAction={deletePromoBandAction}
              formNoValidate
              className="rad-btn rad-gh rad-pse__del"
              onClick={(e) => {
                if (!window.confirm(c.delConfirm)) e.preventDefault();
                else setDirty(false);
              }}
            >
              <Trash2 width={15} height={15} strokeWidth={1.5} aria-hidden />
              {c.del}
            </button>
          ) : null}
        </div>
      </div>

      <aside className="rad-pse__preview" aria-label={c.preview}>
        <div className="rad-pse__bar">
          <b>
            <i aria-hidden /> {c.preview}
          </b>
          <div className="rad-pse__seg rad-pse__seg--sm" role="group" aria-label={c.previewLang}>
            {(["ar", "en"] as const).map((l) => (
              <button key={l} type="button" aria-pressed={lang === l} onClick={() => setLang(l)}>
                {l === "ar" ? "ع" : "EN"}
              </button>
            ))}
          </div>
          <div className="rad-pse__seg rad-pse__seg--sm" role="group">
            <button type="button" aria-pressed={device === "desk"} onClick={() => setDevice("desk")} aria-label={c.previewDesk}>
              <Monitor width={15} height={15} strokeWidth={1.5} aria-hidden />
            </button>
            <button type="button" aria-pressed={device === "phone"} onClick={() => setDevice("phone")} aria-label={c.previewPhone}>
              <Smartphone width={15} height={15} strokeWidth={1.5} aria-hidden />
            </button>
          </div>
        </div>
        <Stage device={device} lang={lang}>
          <PromoCarousel slides={preview} labels={labels[lang]} rtl={lang === "ar"} variant="preview" still />
        </Stage>
      </aside>
    </form>
  );
}
