"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { ChevronLeft, ChevronRight, Expand, Shrink, ZoomIn } from "lucide-react";
import { OudTeardown } from "@/components/oud3d/oud-teardown";
import { pieceChapters } from "@/components/storefront/piece/piece-anatomy";
import { DepthFieldMedia } from "@/components/storefront/depth-field-media";
import { stageFrameStyle } from "@/lib/catalog/image-focal";
import type { Piece } from "@/lib/catalog/piece";
import type { PieceCopy } from "@/lib/storefront/piece-copy";

type Tab = "photos" | "anatomy";

/**
 * The piece's stage, made to be used like an app: its photographs (swipe,
 * arrows, thumbnails, tap to zoom) and its anatomy (tap a part or the arrows;
 * drag to turn it), in a panel that can fill the screen. Nothing here waits
 * on the page's scroll.
 */
export function PieceShowcase({
  piece,
  copy,
  rtl,
  onZoom,
}: {
  piece: Piece;
  copy: PieceCopy;
  rtl: boolean;
  onZoom: (i: number) => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const views = piece.views;
  const chapters = pieceChapters(piece, copy);
  const hasAnatomy = chapters.length > 0 && piece.oud != null;
  const [tab, setTab] = useState<Tab>("photos");
  const [shown, setShown] = useState<Tab[]>(["photos"]);
  const [at, setAt] = useState(0);
  const [step, setStep] = useState(-1);
  const [full, setFull] = useState(false);

  const open = (t: Tab) => {
    setTab(t);
    setShown((s) => (s.includes(t) ? s : [...s, t]));
  };

  // photographs: the track scrolls (a swipe on a phone); arrows and thumbnails scroll it
  const goPhoto = useCallback(
    (i: number) => {
      const el = track.current;
      if (!el || !views.length) return;
      const n = (i + views.length) % views.length;
      const slide = el.children[n] as HTMLElement | undefined;
      if (!slide) return;
      const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      el.scrollTo({ left: slide.offsetLeft - el.offsetLeft, behavior: calm ? "auto" : "smooth" });
      setAt(n);
    },
    [views.length]
  );
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    let t = 0;
    const read = () => {
      window.clearTimeout(t);
      t = window.setTimeout(() => {
        const w = el.clientWidth || 1;
        setAt(Math.min(views.length - 1, Math.max(0, Math.round(Math.abs(el.scrollLeft) / w))));
      }, 60);
    };
    el.addEventListener("scroll", read, { passive: true });
    return () => {
      el.removeEventListener("scroll", read);
      window.clearTimeout(t);
    };
  }, [views.length]);

  // the anatomy, a chapter at a time
  const goStep = (s: number) => setStep(Math.max(-1, Math.min(chapters.length - 1, s)));
  // a sideways swipe on the anatomy's card turns the page, as in an app
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const swipeStart = (e: React.PointerEvent) => {
    if (e.pointerType === "mouse") return;
    swipe.current = { x: e.clientX, y: e.clientY };
  };
  const swipeEnd = (e: React.PointerEvent) => {
    const s = swipe.current;
    swipe.current = null;
    if (!s) return;
    const dx = e.clientX - s.x;
    if (Math.abs(dx) < 44 || Math.abs(dx) < Math.abs(e.clientY - s.y) * 1.4) return;
    goStep(step + ((rtl ? dx > 0 : dx < 0) ? 1 : -1));
  };

  // full screen: the panel takes the whole screen, the page behind stays still
  useEffect(() => {
    document.documentElement.classList.toggle("ro-pc-lock", full);
    // the site's own bars step aside while the piece has the screen
    document.documentElement.classList.toggle("ro-sc-full", full);
    if (!full) return;
    const key = (e: KeyboardEvent) => e.key === "Escape" && setFull(false);
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("keydown", key);
      document.documentElement.classList.remove("ro-pc-lock", "ro-sc-full");
    };
  }, [full]);
  // keep the same photograph in view when the panel changes size
  useEffect(() => {
    const id = window.setTimeout(() => goPhoto(at), 30);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only on resize of the panel
  }, [full]);

  const keys = (e: React.KeyboardEvent) => {
    const fwd = rtl ? "ArrowLeft" : "ArrowRight";
    const back = rtl ? "ArrowRight" : "ArrowLeft";
    if (e.key !== fwd && e.key !== back) return;
    const d = e.key === fwd ? 1 : -1;
    if (tab === "photos") goPhoto(at + d);
    else goStep(step + d);
    e.preventDefault();
  };

  const Prev = rtl ? ChevronRight : ChevronLeft;
  const Next = rtl ? ChevronLeft : ChevronRight;
  const cur = views[at];
  const chapter = step >= 0 ? chapters[step] : null;

  return (
    <div
      ref={root}
      className="ro-sc"
      data-tab={tab}
      data-full={full || undefined}
      data-presentation={
        piece.presentation === "depth_field" || piece.presentation === "brand_stage"
          ? piece.presentation
          : undefined
      }
      role={full ? "dialog" : undefined}
      aria-modal={full || undefined}
      aria-label={piece.name}
      onKeyDown={keys}
    >
      <div className="ro-sc__bar">
        {hasAnatomy ? (
          <div className="ro-sc__tabs" role="tablist" aria-label={copy.showcase}>
            <button type="button" role="tab" id="sc-photos" aria-selected={tab === "photos"} aria-controls="sc-panel-photos" onClick={() => open("photos")}>
              {copy.photos}
              <small>
                <bdi dir="ltr">{views.length}</bdi>
              </small>
            </button>
            <button type="button" role="tab" id="sc-anatomy" aria-selected={tab === "anatomy"} aria-controls="sc-panel-anatomy" onClick={() => open("anatomy")}>
              {copy.anatomy}
              <small>3D</small>
            </button>
          </div>
        ) : (
          <span />
        )}
        <button type="button" className="ro-sc__icon" onClick={() => setFull((f) => !f)} aria-label={full ? copy.exitFull : copy.enterFull}>
          {full ? <Shrink className="size-[18px]" strokeWidth={1.5} aria-hidden /> : <Expand className="size-[18px]" strokeWidth={1.5} aria-hidden />}
        </button>
      </div>

      {/* photographs */}
      <div id="sc-panel-photos" role={hasAnatomy ? "tabpanel" : undefined} aria-labelledby={hasAnatomy ? "sc-photos" : undefined} className="ro-sc__panel ro-sc__photos" hidden={tab !== "photos"}>
        {views.length ? (
          <>
            <div ref={track} className="ro-sc__track" tabIndex={0} aria-label={copy.views}>
              {views.map((v, i) => (
                <figure
                  key={`${i}:${v.path}`}
                  className="ro-sc__slide"
                  data-tone={v.tone.light ? "light" : "dark"}
                  style={{ "--edge": v.tone.light ? "var(--ink-950)" : v.tone.edge } as CSSProperties}
                  aria-label={`${i + 1} / ${views.length}: ${v.label}`}
                >
                  <button type="button" onClick={() => onZoom(i)} aria-label={`${copy.open}: ${v.label}`}>
                    {/* Same 4:5 crop plane as admin ImageFocalEditor — object-position must match. */}
                    <span className="ro-sc__frame">
                      {piece.presentation === "depth_field" ? (
                        <DepthFieldMedia
                          path={v.path}
                          blurPath={v.blurPath}
                          alt={v.alt}
                          ellipse={v.ellipse}
                          priority={i === 0}
                          className="ro-sc__dof"
                        />
                      ) : (
                        // eslint-disable-next-line @next/next/no-img-element -- uploads are served as they are
                        <img
                          src={v.path}
                          alt={v.alt}
                          width={v.tone.width}
                          height={v.tone.height}
                          loading={i === 0 ? "eager" : "lazy"}
                          fetchPriority={i === 0 ? "high" : "auto"}
                          decoding="async"
                          draggable={false}
                          className={piece.presentation === "brand_stage" ? "ro-stage-fit" : undefined}
                          style={
                            piece.presentation === "brand_stage"
                              ? stageFrameStyle(v.ellipse.focalX, v.ellipse.focalY, v.stageScale)
                              : {
                                  objectPosition: `${v.ellipse.focalX}% ${v.ellipse.focalY}%`,
                                }
                          }
                        />
                      )}
                    </span>
                  </button>
                </figure>
              ))}
            </div>
            {views.length > 1 ? (
              <>
                <button type="button" className="ro-sc__arrow is-prev" onClick={() => goPhoto(at - 1)} aria-label={copy.prev}>
                  <Prev className="size-5" strokeWidth={1.5} aria-hidden />
                </button>
                <button type="button" className="ro-sc__arrow is-next" onClick={() => goPhoto(at + 1)} aria-label={copy.next}>
                  <Next className="size-5" strokeWidth={1.5} aria-hidden />
                </button>
              </>
            ) : null}
            <div className="ro-sc__foot">
              <p className="ro-sc__cap" aria-live="polite">
                <bdi dir="ltr" className="ro-sc__count">
                  {at + 1} / {views.length}
                </bdi>
                <span>{cur?.label}</span>
              </p>
              <button type="button" className="ro-sc__zoom" onClick={() => onZoom(at)}>
                <ZoomIn className="size-4" strokeWidth={1.5} aria-hidden /> {copy.look}
              </button>
            </div>
            {views.length > 1 ? (
              <div className="ro-sc__thumbs" role="group" aria-label={copy.views}>
                {views.map((v, i) => (
                  <button key={`${i}:${v.path}`} type="button" aria-current={i === at ? "true" : undefined} aria-label={v.label} onClick={() => goPhoto(i)}>
                    {piece.presentation === "depth_field" ? (
                      <DepthFieldMedia path={v.path} blurPath={v.blurPath} alt="" ellipse={v.ellipse} className="ro-sc__dof-thumb" />
                    ) : (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={v.path}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        className={piece.presentation === "brand_stage" ? "ro-stage-fit" : undefined}
                        style={
                          piece.presentation === "brand_stage"
                            ? stageFrameStyle(v.ellipse.focalX, v.ellipse.focalY, v.stageScale)
                            : {
                                objectPosition: `${v.ellipse.focalX}% ${v.ellipse.focalY}%`,
                              }
                        }
                      />
                    )}
                  </button>
                ))}
              </div>
            ) : null}
          </>
        ) : (
          <div className="ro-sc__empty" aria-hidden />
        )}
      </div>

      {/* anatomy: built only once it is opened */}
      {hasAnatomy ? (
        <div id="sc-panel-anatomy" role="tabpanel" aria-labelledby="sc-anatomy" className="ro-sc__panel ro-sc__anatomy" hidden={tab !== "anatomy"}>
          {shown.includes("anatomy") ? <OudTeardown params={piece.oud!} chapters={chapters} label={`${copy.anatomy}: ${piece.name}`} step={step} /> : null}
          <div className="ro-sc__sheet" onPointerDown={swipeStart} onPointerUp={swipeEnd} onPointerCancel={() => (swipe.current = null)}>
          <div className="ro-sc__story" aria-live="polite">
            <p className="ro-sc__kicker">
              {chapter ? (
                <bdi dir="ltr">
                  {String(step + 1).padStart(2, "0")} / {String(chapters.length).padStart(2, "0")}
                </bdi>
              ) : (
                copy.anatomyKicker
              )}
            </p>
            <h3 key={`t${step}`}>{chapter ? chapter.title : copy.anatomyWhole}</h3>
            <p key={`l${step}`}>{chapter ? chapter.lines.join(" · ") : copy.anatomyHow}</p>
          </div>
          <div className="ro-sc__steps">
            <button type="button" className="ro-sc__round" onClick={() => goStep(step - 1)} disabled={step < 0} aria-label={copy.prev}>
              <Prev className="size-5" strokeWidth={1.5} aria-hidden />
            </button>
            <div className="ro-sc__chips" role="group" aria-label={copy.anatomy}>
              <button type="button" aria-pressed={step === -1} onClick={() => goStep(-1)}>
                {copy.anatomyWholeShort}
              </button>
              {chapters.map((c, i) => (
                <button key={c.title} type="button" aria-pressed={step === i} onClick={() => goStep(i)}>
                  {c.title}
                </button>
              ))}
            </div>
            {/* phone: where we are, as dots that can be tapped */}
            <div className="ro-sc__dots" role="group" aria-label={copy.anatomy}>
              {[-1, ...chapters.map((_, i) => i)].map((i) => (
                <button
                  key={i}
                  type="button"
                  aria-pressed={step === i}
                  aria-label={i < 0 ? copy.anatomyWholeShort : chapters[i]!.title}
                  onClick={() => goStep(i)}
                >
                  <span aria-hidden />
                </button>
              ))}
            </div>
            <button type="button" className="ro-sc__round" onClick={() => goStep(step + 1)} disabled={step >= chapters.length - 1} aria-label={copy.next}>
              <Next className="size-5" strokeWidth={1.5} aria-hidden />
            </button>
          </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
