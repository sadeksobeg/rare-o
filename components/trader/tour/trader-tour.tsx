"use client";

/**
 * Trader portal guided tours: spotlight + arrowed card, one tour per page, shown once.
 *
 * Client-bundle rule: this file may import only React, next/navigation, lucide-react,
 * the pure-data registry and the "use server" action module (which reaches the client as
 * an action reference, never as code). Never import Prisma, `server-only`, `next/headers`
 * or a module that does.
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { usePathname } from "next/navigation";
import { CircleHelp, X } from "lucide-react";
import { recordTraderTourAction } from "@/app/trader/tour-actions";
import {
  TRADER_TOURS,
  hasSeenTour,
  parseTourSeenState,
  tourIdForPath,
  type TourDef,
  type TourSeenState,
  type TourStatus,
  type TourStep,
  type TraderTourId,
} from "@/lib/trader/tours/registry";

type Locale = "ar" | "en";

type Ctx = {
  /** Tour for the current page, if any. */
  currentTourId: TraderTourId | null;
  start: (id: TraderTourId) => void;
  active: boolean;
};

const TourContext = createContext<Ctx | null>(null);

const AUTO_DELAY_MS = 700;
const GAP = 14; // space between target and card (room for the arrow)
const EDGE = 8; // keep the card this far from the viewport edge
const PAD = 6; // spotlight padding around the target

function storageKey(traderId: string) {
  return `ro.trader.tours.${traderId}`;
}

function readLocal(traderId: string): TourSeenState {
  try {
    return parseTourSeenState(JSON.parse(window.localStorage.getItem(storageKey(traderId)) || "{}"));
  } catch {
    return {};
  }
}

function writeLocal(traderId: string, state: TourSeenState) {
  try {
    window.localStorage.setItem(storageKey(traderId), JSON.stringify(state));
  } catch {
    /* private mode / quota — the server copy still holds */
  }
}

function mergeSeen(a: TourSeenState, b: TourSeenState): TourSeenState {
  const out: TourSeenState = { ...a };
  for (const [k, v] of Object.entries(b) as [TraderTourId, NonNullable<TourSeenState[TraderTourId]>][]) {
    const cur = out[k];
    if (!cur || v.v > cur.v) out[k] = v;
  }
  return out;
}

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function isVisible(el: Element) {
  const r = el.getBoundingClientRect();
  if (r.width < 1 || r.height < 1) return false;
  const cs = window.getComputedStyle(el);
  return cs.visibility !== "hidden" && cs.display !== "none";
}

function targetElements(step: TourStep): HTMLElement[] {
  if (!step.target) return [];
  const names = typeof step.target === "string" ? [step.target] : step.target;
  const found: HTMLElement[] = [];
  for (const name of names) {
    const els = Array.from(document.querySelectorAll<HTMLElement>(`[data-tour="${name}"]`)).filter(isVisible);
    if (els.length === 0) continue;
    if (!step.union) return [els[0]!];
    found.push(els[0]!);
  }
  return found;
}

type Box = { top: number; left: number; width: number; height: number };

function unionBox(els: HTMLElement[]): Box | null {
  if (els.length === 0) return null;
  let t = Infinity, l = Infinity, b = -Infinity, r = -Infinity;
  for (const el of els) {
    const x = el.getBoundingClientRect();
    t = Math.min(t, x.top);
    l = Math.min(l, x.left);
    b = Math.max(b, x.bottom);
    r = Math.max(r, x.right);
  }
  return { top: t, left: l, width: r - l, height: b - t };
}

/** Steps whose target is on screen now (centred steps always stay). */
function resolveSteps(tour: TourDef): TourStep[] {
  return tour.steps.filter((s) => !s.target || targetElements(s).length > 0);
}

function otherModalOpen() {
  return Array.from(document.querySelectorAll('[aria-modal="true"], [role="alertdialog"]')).some(
    (el) => !el.closest("[data-ro-tour]") && isVisible(el)
  );
}

type ActiveTour = { tour: TourDef; steps: TourStep[]; index: number; returnFocus: HTMLElement | null };

export function TraderTourProvider({
  traderId,
  initialSeen,
  locale,
  children,
}: {
  traderId: string;
  initialSeen: TourSeenState;
  locale: string;
  children: ReactNode;
}) {
  const pathname = usePathname() || "";
  const currentTourId = tourIdForPath(pathname);
  const [seen, setSeen] = useState<TourSeenState>(initialSeen);
  const [active, setActive] = useState<ActiveTour | null>(null);
  const activeRef = useRef<ActiveTour | null>(null);
  activeRef.current = active;
  const seenRef = useRef(seen);
  seenRef.current = seen;
  const lang: Locale = locale === "en" ? "en" : "ar";

  // Merge the device copy; re-send anything the server missed (e.g. it was offline).
  useEffect(() => {
    const local = readLocal(traderId);
    const merged = mergeSeen(initialSeen, local);
    setSeen(merged);
    writeLocal(traderId, merged);
    for (const [id, e] of Object.entries(local) as [TraderTourId, NonNullable<TourSeenState[TraderTourId]>][]) {
      const srv = initialSeen[id];
      if (!srv || srv.v < e.v) void recordTraderTourAction(id, e.s).catch(() => undefined);
    }
    // initialSeen is a server snapshot for this trader; run once per trader.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [traderId]);

  const markSeen = useCallback(
    (tour: TourDef, status: TourStatus) => {
      const next: TourSeenState = {
        ...seenRef.current,
        [tour.id]: { v: tour.version, s: status, at: new Date().toISOString() },
      };
      setSeen(next);
      writeLocal(traderId, next);
      void recordTraderTourAction(tour.id, status).catch(() => undefined);
    },
    [traderId]
  );

  const start = useCallback((id: TraderTourId) => {
    if (activeRef.current) return;
    const tour = TRADER_TOURS[id];
    const steps = resolveSteps(tour);
    if (steps.length === 0) return;
    const ae = document.activeElement;
    setActive({ tour, steps, index: 0, returnFocus: ae instanceof HTMLElement ? ae : null });
  }, []);

  const close = useCallback(
    (status: TourStatus) => {
      const a = activeRef.current;
      if (!a) return;
      markSeen(a.tour, status);
      setActive(null);
      const back =
        (a.returnFocus && a.returnFocus !== document.body && document.contains(a.returnFocus)
          ? a.returnFocus
          : null) ??
        document.querySelector<HTMLElement>('[data-tour="help"]');
      window.requestAnimationFrame(() => back?.focus({ preventScroll: true }));
    },
    [markSeen]
  );

  // Leaving the page mid-tour counts as skipping it.
  const lastPath = useRef(pathname);
  useEffect(() => {
    if (lastPath.current !== pathname) {
      lastPath.current = pathname;
      if (activeRef.current) close("skipped");
    }
  }, [pathname, close]);

  // First visit to a page → its tour, once. Retry briefly while streamed content lands.
  useEffect(() => {
    if (!currentTourId) return;
    const tour = TRADER_TOURS[currentTourId];
    if (hasSeenTour(seenRef.current, tour)) return;
    let tries = 0;
    let timer: ReturnType<typeof setTimeout>;
    const attempt = () => {
      if (activeRef.current || hasSeenTour(seenRef.current, tour)) return;
      const ready =
        document.visibilityState === "visible" &&
        !otherModalOpen() &&
        resolveSteps(tour).some((s) => s.target);
      if (ready) start(currentTourId);
      else if (++tries < 6) timer = setTimeout(attempt, 800);
    };
    timer = setTimeout(attempt, AUTO_DELAY_MS);
    return () => clearTimeout(timer);
  }, [currentTourId, start]);

  const ctx = useMemo<Ctx>(
    () => ({ currentTourId, start, active: Boolean(active) }),
    [currentTourId, start, active]
  );

  return (
    <TourContext.Provider value={ctx}>
      {children}
      {active ? (
        <TourOverlay
          key={active.tour.id}
          active={active}
          lang={lang}
          onIndex={(index) => setActive((a) => (a ? { ...a, index } : a))}
          onClose={close}
        />
      ) : null}
    </TourContext.Provider>
  );
}

const UI = {
  ar: {
    next: "التالي",
    back: "السابق",
    skip: "تخطَّ الجولة",
    done: "إنهاء",
    close: "إغلاق الجولة",
    stepOf: (i: number, n: number) => `الخطوة ${i} من ${n}`,
    help: "مساعدة: جولة هذه الصفحة",
    helpShort: "مساعدة",
  },
  en: {
    next: "Next",
    back: "Back",
    skip: "Skip tour",
    done: "Finish",
    close: "Close tour",
    stepOf: (i: number, n: number) => `Step ${i} of ${n}`,
    help: "Help: tour this page",
    helpShort: "Help",
  },
} as const;

type Placement = "top" | "bottom" | "dock-top" | "dock-bottom" | "center";
type Layout = { hole: Box | null; top: number; left: number; width: number; placement: Placement; arrowX: number };

function TourOverlay({
  active,
  lang,
  onIndex,
  onClose,
}: {
  active: ActiveTour;
  lang: Locale;
  onIndex: (i: number) => void;
  onClose: (s: TourStatus) => void;
}) {
  const { steps, index } = active;
  const step = steps[index]!;
  const total = steps.length;
  const last = index === total - 1;
  const t = UI[lang];
  const uid = useId();
  const cardRef = useRef<HTMLDivElement>(null);
  const [layout, setLayout] = useState<Layout | null>(null);
  const [shown, setShown] = useState(false);
  const reduced = useMemo(prefersReducedMotion, []);

  const measure = useCallback(() => {
    const card = cardRef.current;
    if (!card) return;
    const vw = document.documentElement.clientWidth;
    const vh = window.innerHeight;
    const width = Math.min(380, vw - EDGE * 2);
    const h = card.offsetHeight;
    const els = targetElements(step);
    const box = unionBox(els);
    if (!box) {
      setLayout({ hole: null, top: Math.max(EDGE, (vh - h) / 2), left: (vw - width) / 2, width, placement: "center", arrowX: 0 });
      return;
    }
    // Clip the spotlight to the viewport (tall lists).
    const top = Math.max(box.top - PAD, 0);
    const bottom = Math.min(box.top + box.height + PAD, vh);
    const hole: Box = {
      top,
      left: Math.max(box.left - PAD, 0),
      width: Math.min(box.width + PAD * 2, vw),
      height: Math.max(bottom - top, 0),
    };
    const cx = box.left + box.width / 2;
    let left = Math.min(Math.max(cx - width / 2, EDGE), vw - width - EDGE);
    const below = vh - (hole.top + hole.height);
    const above = hole.top;
    let placement: Placement;
    let y: number;
    if (below >= h + GAP + EDGE) {
      placement = "bottom";
      y = hole.top + hole.height + GAP;
    } else if (above >= h + GAP + EDGE) {
      placement = "top";
      y = hole.top - GAP - h;
    } else if (hole.height > vh * 0.45 && vh - h - GAP - EDGE - hole.top > 96) {
      // Taller than the screen (a list): spotlight its top part, card underneath with the arrow.
      hole.height = vh - h - GAP - EDGE - hole.top;
      placement = "bottom";
      y = hole.top + hole.height + GAP;
    } else {
      // No room beside the target: dock on the side away from it, full width on phones.
      const targetLow = hole.top + hole.height / 2 > vh / 2;
      placement = targetLow ? "dock-top" : "dock-bottom";
      y = targetLow ? EDGE : vh - h - EDGE;
      left = (vw - width) / 2;
    }
    const arrowX = Math.min(Math.max(cx - left, 22), width - 22);
    setLayout({ hole, top: y, left, width, placement, arrowX });
  }, [step]);

  // Bring the target into view, then measure; follow scroll/resize while open.
  useLayoutEffect(() => {
    const els = targetElements(step);
    const el = els[0];
    if (el) {
      const r = unionBox(els)!;
      const vh = window.innerHeight;
      const fits = r.top >= 72 && r.top + r.height <= vh - 84;
      if (!fits) {
        if (r.height > vh * 0.6) {
          // Tall target: bring its top just under the sticky header.
          window.scrollTo({ top: window.scrollY + r.top - 84, behavior: reduced ? "auto" : "smooth" });
        } else {
          el.scrollIntoView({ block: "center", inline: "nearest", behavior: reduced ? "auto" : "smooth" });
        }
      }
    }
    measure();
    let raf = 0;
    const onMove = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(measure);
    };
    window.addEventListener("scroll", onMove, { passive: true, capture: true });
    window.addEventListener("resize", onMove);
    const ro = new ResizeObserver(onMove);
    if (cardRef.current) ro.observe(cardRef.current);
    els.forEach((e) => ro.observe(e));
    // Smooth scrolling settles over a few frames.
    const settle = window.setTimeout(onMove, reduced ? 0 : 420);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(settle);
      window.removeEventListener("scroll", onMove, { capture: true });
      window.removeEventListener("resize", onMove);
      ro.disconnect();
    };
  }, [step, measure, reduced]);

  // Focus the card on every step so the new title/body is announced. Waits for the
  // first layout: a card that is still visibility:hidden cannot take focus.
  const placed = layout !== null;
  useEffect(() => {
    if (!placed) return;
    setShown(true);
    cardRef.current?.focus({ preventScroll: true });
  }, [index, placed]);

  const go = useCallback(
    (d: 1 | -1) => {
      const n = index + d;
      if (n < 0) return;
      if (n >= total) onClose("done");
      else onIndex(n);
    },
    [index, total, onIndex, onClose]
  );

  const onKeyDown = (e: KeyboardEvent | React.KeyboardEvent) => {
    if (e.key === "Escape") {
      e.preventDefault();
      onClose("skipped");
      return;
    }
    const tag = (e.target as HTMLElement).tagName;
    if ((e.key === "ArrowLeft" || e.key === "ArrowRight") && tag !== "INPUT") {
      e.preventDefault();
      const rtl = document.documentElement.dir === "rtl" || lang === "ar";
      const forward = e.key === (rtl ? "ArrowLeft" : "ArrowRight");
      go(forward ? 1 : -1);
      return;
    }
    if (e.key === "Tab") {
      // Keep focus inside the card (aria-modal).
      const card = cardRef.current;
      if (!card) return;
      const f = Array.from(card.querySelectorAll<HTMLElement>("button:not([disabled])"));
      if (f.length === 0) return;
      const first = f[0]!;
      const lastEl = f[f.length - 1]!;
      if (e.shiftKey && (document.activeElement === first || document.activeElement === card)) {
        e.preventDefault();
        lastEl.focus();
      } else if (!e.shiftKey && document.activeElement === lastEl) {
        e.preventDefault();
        first.focus();
      }
    }
  };

  // Keys also work when focus has drifted outside the card (e.g. a click on the scrim).
  const keyRef = useRef(onKeyDown);
  keyRef.current = onKeyDown;
  useEffect(() => {
    const onDocKey = (e: KeyboardEvent) => {
      if (cardRef.current?.contains(e.target as Node)) return; // handled by the card
      if (e.key === "Escape" || e.key === "ArrowLeft" || e.key === "ArrowRight" || e.key === "Tab") {
        if (e.key === "Tab") {
          e.preventDefault();
          cardRef.current?.querySelector<HTMLElement>("button")?.focus();
          return;
        }
        keyRef.current(e);
      }
    };
    document.addEventListener("keydown", onDocKey);
    return () => document.removeEventListener("keydown", onDocKey);
  }, []);

  const hole = layout?.hole ?? null;
  const placement = layout?.placement ?? "center";
  const showArrow = placement === "top" || placement === "bottom";

  return (
    <div data-ro-tour className="ro-tour" data-reduced={reduced ? "true" : undefined}>
      {/* Scrim = four plain panels around the spotlight (renders the same everywhere). */}
      {hole ? (
        <>
          <div className="ro-tour-scrim" aria-hidden="true" style={{ top: 0, left: 0, right: 0, height: hole.top }} />
          <div
            className="ro-tour-scrim"
            aria-hidden="true"
            style={{ top: hole.top + hole.height, left: 0, right: 0, bottom: 0 }}
          />
          <div
            className="ro-tour-scrim"
            aria-hidden="true"
            style={{ top: hole.top, left: 0, width: hole.left, height: hole.height }}
          />
          <div
            className="ro-tour-scrim"
            aria-hidden="true"
            style={{ top: hole.top, left: hole.left + hole.width, right: 0, height: hole.height }}
          />
        </>
      ) : (
        <div className="ro-tour-scrim" aria-hidden="true" style={{ inset: 0 }} />
      )}
      {hole ? (
        <div
          className="ro-tour-ring"
          aria-hidden="true"
          style={{ transform: `translate(${hole.left}px, ${hole.top}px)`, width: hole.width, height: hole.height }}
        />
      ) : null}

      <div
        ref={cardRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${uid}-t`}
        aria-describedby={`${uid}-b`}
        tabIndex={-1}
        dir={lang === "ar" ? "rtl" : "ltr"}
        lang={lang}
        className="ro-tour-card"
        onKeyDown={onKeyDown}
        data-placement={placement}
        data-shown={shown && layout ? "true" : undefined}
        style={{
          top: layout?.top ?? 0,
          left: layout?.left ?? 0,
          width: layout?.width ?? 360,
          visibility: layout ? "visible" : "hidden",
        }}
      >
        {showArrow ? (
          <span className="ro-tour-arrow" aria-hidden="true" style={{ left: (layout?.arrowX ?? 0) - 8 }} />
        ) : null}
        <div className="ro-tour-head">
          <p className="ro-tour-count" aria-live="polite">
            {t.stepOf(index + 1, total)}
          </p>
          <button type="button" className="ro-tour-x" aria-label={t.close} onClick={() => onClose("skipped")}>
            <X width={16} height={16} strokeWidth={1.5} aria-hidden />
          </button>
        </div>
        <h2 id={`${uid}-t`} className="ro-tour-title">
          {step.title[lang]}
        </h2>
        <p id={`${uid}-b`} className="ro-tour-body">
          {step.body[lang]}
        </p>
        <div className="ro-tour-dots" aria-hidden="true">
          {steps.map((_, i) => (
            <i key={i} data-on={i === index ? "true" : undefined} data-done={i < index ? "true" : undefined} />
          ))}
        </div>
        <div className="ro-tour-foot">
          {!last ? (
            <button type="button" className="ro-tour-skip" onClick={() => onClose("skipped")}>
              {t.skip}
            </button>
          ) : (
            <span />
          )}
          <div className="ro-tour-nav">
            {index > 0 ? (
              <button type="button" className="rad-btn rad-gh rad-sm" onClick={() => go(-1)}>
                {t.back}
              </button>
            ) : null}
            <button type="button" className="rad-btn rad-pri rad-sm" onClick={() => go(1)}>
              {last ? t.done : t.next}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Header «?» button: replays the current page's tour. Hidden on pages without one. */
export function TraderTourHelpButton({ locale, className }: { locale: string; className?: string }) {
  const ctx = useContext(TourContext);
  const t = UI[locale === "en" ? "en" : "ar"];
  if (!ctx || !ctx.currentTourId) return null;
  const id = ctx.currentTourId;
  return (
    <button
      type="button"
      className={className}
      data-tour="help"
      aria-label={t.help}
      title={t.helpShort}
      aria-haspopup="dialog"
      aria-expanded={ctx.active}
      onClick={() => ctx.start(id)}
    >
      <CircleHelp width={18} height={18} strokeWidth={1.5} aria-hidden />
    </button>
  );
}
