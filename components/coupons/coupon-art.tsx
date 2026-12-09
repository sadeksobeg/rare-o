/**
 * Coupon art: five templates drawn in SVG from the brand palette, three themes,
 * and three poster formats. Pure markup (no hooks), so the same art renders on
 * the server, in the lab editor, and in the PNG/SVG export.
 */
import QRCode from "qrcode";
import { P, THEMES, type ThemeColors } from "@/lib/coupons/palette";
import type { CouponTemplate, CouponTheme } from "@/lib/coupons/constants";

export type ArtData = {
  template: CouponTemplate;
  theme: CouponTheme;
  lang: "ar" | "en";
  /** "20%", "$25", or a short phrase for free shipping */
  valueText: string;
  /** "خصم" / "OFF" */
  valueLabel: string;
  headline: string;
  subline: string;
  code: string;
  expiry: string | null;
  serial: number | null;
  qrUrl: string | null;
  /** eyebrow line, e.g. "RARE OUD · 2027" */
  eyebrow?: string;
};

export const CARD_SIZE: Record<CouponTemplate, { w: number; h: number }> = {
  ticket: { w: 1000, h: 460 },
  mihrab: { w: 640, h: 880 },
  rosette: { w: 800, h: 800 },
  band: { w: 1200, h: 380 },
  seal: { w: 760, h: 880 },
};

export const POSTER_SIZE = {
  square: { w: 1080, h: 1080 },
  story: { w: 1080, h: 1920 },
  banner: { w: 1600, h: 730 },
} as const;
export type PosterFormat = keyof typeof POSTER_SIZE;

/** Font stacks. The export removes the var() part and embeds the named faces. */
export const F = {
  arDisplay: "var(--font-amiri), 'Amiri', serif",
  enDisplay: "var(--font-cormorant), 'Cormorant Garamond', serif",
  arBody: "var(--font-plex-ar), 'IBM Plex Sans Arabic', sans-serif",
  enBody: "var(--font-source), 'Source Sans 3', sans-serif",
};

const display = (lang: "ar" | "en") => (lang === "ar" ? F.arDisplay : F.enDisplay);
const body = (lang: "ar" | "en") => (lang === "ar" ? F.arBody : F.enBody);
const num = F.enDisplay;

// ───────────────────────────── geometry ─────────────────────────────

/** Eight-pointed star (khatam): 16 vertices alternating outer and inner radius. */
export function starPath(cx: number, cy: number, r: number, inner = 0.765): string {
  const pts: string[] = [];
  for (let i = 0; i < 16; i += 1) {
    const a = (Math.PI / 8) * i - Math.PI / 2;
    const rr = i % 2 === 0 ? r : r * inner;
    pts.push(`${(cx + rr * Math.cos(a)).toFixed(2)},${(cy + rr * Math.sin(a)).toFixed(2)}`);
  }
  return `M${pts.join("L")}Z`;
}

function qrPath(text: string): { d: string; size: number } {
  const q = QRCode.create(text, { errorCorrectionLevel: "M" });
  const n = q.modules.size;
  let d = "";
  for (let y = 0; y < n; y += 1) {
    for (let x = 0; x < n; x += 1) {
      if (q.modules.get(y, x)) d += `M${x} ${y}h1v1h-1z`;
    }
  }
  return { d, size: n };
}

function Qr({ text, x, y, size, fg, bg }: { text: string; x: number; y: number; size: number; fg: string; bg: string }) {
  const q = qrPath(text);
  const pad = size * 0.08;
  return (
    <g>
      <rect x={x - pad} y={y - pad} width={size + pad * 2} height={size + pad * 2} rx={pad} fill={bg} />
      <g transform={`translate(${x} ${y}) scale(${size / q.size})`}>
        <path d={q.d} fill={fg} shapeRendering="crispEdges" />
      </g>
    </g>
  );
}

function Defs({ id, t }: { id: string; t: ThemeColors }) {
  return (
    <defs>
      <linearGradient id={`${id}-card`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor={t.card} />
        <stop offset="1" stopColor={t.cardEdge} />
      </linearGradient>
      <linearGradient id={`${id}-foil`} x1="0" y1="0" x2="1" y2="0.4">
        <stop offset="0" stopColor={t.foil[0]} stopOpacity="0.8" />
        <stop offset="0.45" stopColor={t.foil[1]} />
        <stop offset="0.55" stopColor={t.foil[2]} />
        <stop offset="1" stopColor={t.foil[0]} stopOpacity="0.85" />
      </linearGradient>
      <radialGradient id={`${id}-glow`} cx="0.5" cy="0.45" r="0.6">
        <stop offset="0" stopColor={t.accent} stopOpacity="0.22" />
        <stop offset="1" stopColor={t.accent} stopOpacity="0" />
      </radialGradient>
      <pattern id={`${id}-lattice`} width="56" height="56" patternUnits="userSpaceOnUse">
        <path d={starPath(28, 28, 13)} fill="none" stroke={t.pattern} strokeWidth="0.9" />
        <path d="M0 28H15M41 28H56M28 0V15M28 41V56" stroke={t.pattern} strokeWidth="0.6" />
      </pattern>
    </defs>
  );
}

// Shared text blocks ---------------------------------------------------------

function Value({ d, x, y, size, id, t, anchor = "middle" }: { d: ArtData; x: number; y: number; size: number; id: string; t: ThemeColors; anchor?: "middle" | "start" | "end" }) {
  const long = d.valueText.length > 5;
  return (
    <g>
      <text
        x={x}
        y={y}
        textAnchor={anchor}
        fill={`url(#${id}-foil)`}
        style={{ fontFamily: long ? display(d.lang) : num, fontWeight: 600 }}
        fontSize={long ? size * 0.42 : size}
        direction={long && d.lang === "ar" ? "rtl" : "ltr"}
      >
        {d.valueText}
      </text>
      <text
        x={x}
        y={y + size * (long ? 0.3 : 0.32)}
        textAnchor={anchor}
        fill={t.soft}
        style={{ fontFamily: body(d.lang), fontWeight: 600, letterSpacing: d.lang === "en" ? "0.3em" : "0" }}
        fontSize={size * 0.15}
        direction={d.lang === "ar" ? "rtl" : "ltr"}
      >
        {d.valueLabel}
      </text>
    </g>
  );
}

function Line({ text, x, y, size, fill, font, weight = 400, spacing, lang, anchor = "middle", opacity }: { text: string; x: number; y: number; size: number; fill: string; font: string; weight?: number; spacing?: string; lang: "ar" | "en"; anchor?: "middle" | "start" | "end"; opacity?: number }) {
  if (!text) return null;
  return (
    <text
      x={x}
      y={y}
      textAnchor={anchor}
      fill={fill}
      opacity={opacity}
      fontSize={size}
      direction={lang === "ar" ? "rtl" : "ltr"}
      style={{ fontFamily: font, fontWeight: weight, letterSpacing: spacing }}
    >
      {text}
    </text>
  );
}

function CodeChip({ d, x, y, w, t, size = 28 }: { d: ArtData; x: number; y: number; w: number; t: ThemeColors; size?: number }) {
  return (
    <g>
      <rect x={x - w / 2} y={y - size * 1.25} width={w} height={size * 1.9} rx={size * 0.4} fill="none" stroke={t.gold} strokeWidth="1.5" strokeDasharray="6 5" />
      <text x={x} y={y} textAnchor="middle" fill={t.ink} fontSize={size} direction="ltr" style={{ fontFamily: F.enBody, fontWeight: 700, letterSpacing: "0.16em" }}>
        {d.code}
      </text>
    </g>
  );
}

function expiryText(d: ArtData): string {
  if (!d.expiry) return "";
  return d.lang === "ar" ? `صالح حتى ${d.expiry}` : `Valid until ${d.expiry}`;
}

function serialText(d: ArtData): string {
  return d.serial ? `№ ${String(d.serial).padStart(4, "0")}` : "";
}

// ───────────────────────────── templates ─────────────────────────────

function Ticket({ d, id, t }: { d: ArtData; id: string; t: ThemeColors }) {
  const { w, h } = CARD_SIZE.ticket;
  const cut = 700;
  const shape = `M28 0H${cut - 26}A26 26 0 0 0 ${cut + 26} 0H${w - 28}Q${w} 0 ${w} 28V${h - 28}Q${w} ${h} ${w - 28} ${h}H${cut + 26}A26 26 0 0 0 ${cut - 26} ${h}H28Q0 ${h} 0 ${h - 28}V28Q0 0 28 0Z`;
  const mainX = cut / 2;
  const stubX = cut + (w - cut) / 2;
  return (
    <g>
      <path d={shape} fill={`url(#${id}-card)`} />
      <path d={shape} fill={`url(#${id}-lattice)`} opacity="0.16" />
      <path d={shape} fill={`url(#${id}-glow)`} />
      <rect x={cut} y="0" width={w - cut} height={h} fill={t.cardEdge} opacity="0.35" clipPath={`url(#${id}-tclip)`} />
      <clipPath id={`${id}-tclip`}><path d={shape} /></clipPath>
      <path d={shape} fill="none" stroke={t.gold} strokeWidth="2" opacity="0.55" />
      <rect x="18" y="18" width={cut - 44} height={h - 36} rx="16" fill="none" stroke={t.gold} strokeWidth="1.5" opacity="0.85" />
      <rect x="26" y="26" width={cut - 60} height={h - 52} rx="11" fill="none" stroke={t.gold} strokeWidth="0.6" opacity="0.5" />
      {[[40, 40], [cut - 48, 40], [40, h - 40], [cut - 48, h - 40]].map(([cx, cy], i) => (
        <path key={i} d={starPath(cx, cy, 11)} fill={t.gold} opacity="0.9" />
      ))}
      <line x1={cut} y1="40" x2={cut} y2={h - 40} stroke={t.gold} strokeWidth="2" strokeDasharray="2 10" strokeLinecap="round" />
      <Line text={d.eyebrow ?? "RARE OUD"} x={mainX} y={78} size={15} fill={t.accent} font={F.enBody} weight={600} spacing="0.42em" lang="en" />
      <Line text={d.headline} x={mainX} y={136} size={40} fill={t.ink} font={display(d.lang)} lang={d.lang} />
      <Value d={d} x={mainX} y={282} size={142} id={id} t={t} />
      <Line text={d.subline} x={mainX} y={372} size={20} fill={t.soft} font={body(d.lang)} lang={d.lang} />
      <Line text={expiryText(d)} x={mainX} y={408} size={15} fill={t.soft} font={body(d.lang)} lang={d.lang} opacity={0.75} />
      {d.qrUrl ? <Qr text={d.qrUrl} x={stubX - 72} y={70} size={144} fg={P.ink950} bg={P.sand50} /> : <path d={starPath(stubX, 140, 64)} fill="none" stroke={t.gold} strokeWidth="2" />}
      <Line text={d.lang === "ar" ? "الكود" : "CODE"} x={stubX} y={286} size={13} fill={t.accent} font={body(d.lang)} weight={600} spacing={d.lang === "en" ? "0.35em" : undefined} lang={d.lang} />
      <text x={stubX} y={326} textAnchor="middle" fill={t.ink} fontSize={d.code.length > 12 ? 20 : 26} direction="ltr" style={{ fontFamily: F.enBody, fontWeight: 700, letterSpacing: "0.12em" }}>
        {d.code}
      </text>
      <Line text={serialText(d)} x={stubX} y={400} size={15} fill={t.soft} font={F.enDisplay} weight={600} spacing="0.2em" lang="en" opacity={0.8} />
    </g>
  );
}

function Mihrab({ d, id, t }: { d: ArtData; id: string; t: ThemeColors }) {
  const { w, h } = CARD_SIZE.mihrab;
  const arch = (i: number) =>
    `M${i} ${h - i}V${360 + i * 0.4}C${i} ${180 + i} ${200 + i * 0.4} ${60 + i * 0.9} ${w / 2} ${i * 1.6}C${w - 200 - i * 0.4} ${60 + i * 0.9} ${w - i} ${180 + i} ${w - i} ${360 + i * 0.4}V${h - i}Z`;
  return (
    <g>
      <path d={arch(0)} fill={`url(#${id}-card)`} />
      <path d={arch(0)} fill={`url(#${id}-lattice)`} opacity="0.14" />
      <path d={arch(0)} fill={`url(#${id}-glow)`} />
      <path d={arch(0)} fill="none" stroke={t.gold} strokeWidth="2" opacity="0.5" />
      <path d={arch(20)} fill="none" stroke={t.gold} strokeWidth="1.6" />
      <path d={arch(30)} fill="none" stroke={t.gold} strokeWidth="0.6" opacity="0.55" />
      <line x1={w / 2} y1="60" x2={w / 2} y2="150" stroke={t.gold} strokeWidth="1.2" />
      <path d={`M${w / 2 - 26} 156h52l-10 34h-32z`} fill={t.gold} opacity="0.9" />
      <path d={starPath(w / 2, 214, 20)} fill={t.gold} />
      <circle cx={w / 2} cy="214" r="46" fill={t.gold} opacity="0.1" />
      <Line text={d.eyebrow ?? "RARE OUD"} x={w / 2} y={300} size={14} fill={t.accent} font={F.enBody} weight={600} spacing="0.42em" lang="en" />
      <Line text={d.headline} x={w / 2} y={356} size={40} fill={t.ink} font={display(d.lang)} lang={d.lang} />
      <Value d={d} x={w / 2} y={500} size={150} id={id} t={t} />
      <Line text={d.subline} x={w / 2} y={596} size={20} fill={t.soft} font={body(d.lang)} lang={d.lang} />
      <CodeChip d={d} x={w / 2} y={676} w={330} t={t} size={26} />
      {d.qrUrl ? <Qr text={d.qrUrl} x={w / 2 - 46} y={722} size={92} fg={P.ink950} bg={P.sand50} /> : null}
      <Line text={expiryText(d)} x={w / 2} y={h - 38} size={14} fill={t.soft} font={body(d.lang)} lang={d.lang} opacity={0.8} />
    </g>
  );
}

function Rosette({ d, id, t }: { d: ArtData; id: string; t: ThemeColors }) {
  const c = 400;
  const petals = Array.from({ length: 16 }, (_, i) => i * 22.5);
  return (
    <g>
      <circle cx={c} cy={c} r="392" fill={`url(#${id}-card)`} />
      <circle cx={c} cy={c} r="392" fill={`url(#${id}-lattice)`} opacity="0.12" />
      {Array.from({ length: 48 }, (_, i) => {
        const a = (Math.PI * 2 * i) / 48;
        return <circle key={i} cx={c + 372 * Math.cos(a)} cy={c + 372 * Math.sin(a)} r={i % 2 ? 2.2 : 4} fill={t.gold} opacity="0.85" />;
      })}
      <circle cx={c} cy={c} r="350" fill="none" stroke={t.gold} strokeWidth="1.5" />
      {petals.map((a) => (
        <ellipse key={a} cx={c} cy={c - 250} rx="34" ry="86" fill="none" stroke={t.gold} strokeWidth="1.3" opacity="0.75" transform={`rotate(${a} ${c} ${c})`} />
      ))}
      {petals.map((a) => (
        <path key={`s${a}`} d={starPath(c, c - 330, 7)} fill={t.accent} opacity="0.8" transform={`rotate(${a + 11.25} ${c} ${c})`} />
      ))}
      <circle cx={c} cy={c} r="232" fill={t.card} />
      <circle cx={c} cy={c} r="232" fill={`url(#${id}-glow)`} />
      <circle cx={c} cy={c} r="232" fill="none" stroke={t.gold} strokeWidth="2" />
      <circle cx={c} cy={c} r="220" fill="none" stroke={t.gold} strokeWidth="0.6" opacity="0.6" />
      <Line text={d.headline} x={c} y={262} size={34} fill={t.ink} font={display(d.lang)} lang={d.lang} />
      <Value d={d} x={c} y={402} size={128} id={id} t={t} />
      <CodeChip d={d} x={c} y={512} w={300} t={t} size={22} />
      <Line text={expiryText(d)} x={c} y={566} size={13} fill={t.soft} font={body(d.lang)} lang={d.lang} opacity={0.85} />
    </g>
  );
}

function Band({ d, id, t }: { d: ArtData; id: string; t: ThemeColors }) {
  const { w, h } = CARD_SIZE.band;
  const step = 40;
  let top = `M0 ${step / 2}`;
  for (let x = 0; x < w; x += step) top += `A${step / 2} ${step / 2} 0 0 1 ${x + step} ${step / 2}`;
  let bottom = `L${w} ${h - step / 2}`;
  for (let x = w; x > 0; x -= step) bottom += `A${step / 2} ${step / 2} 0 0 1 ${x - step} ${h - step / 2}`;
  const shape = `${top}${bottom}Z`;
  const rtl = d.lang === "ar";
  const valueX = rtl ? w - 190 : 190;
  const qrX = rtl ? 110 : w - 110;
  return (
    <g>
      <path d={shape} fill={`url(#${id}-card)`} />
      <path d={shape} fill={`url(#${id}-lattice)`} opacity="0.14" />
      <path d={shape} fill={`url(#${id}-glow)`} />
      <path d={shape} fill="none" stroke={t.gold} strokeWidth="2" opacity="0.5" />
      <rect x="22" y="42" width={w - 44} height={h - 84} rx="10" fill="none" stroke={t.gold} strokeWidth="1.4" />
      <line x1={rtl ? w - 380 : 380} y1="70" x2={rtl ? w - 380 : 380} y2={h - 70} stroke={t.gold} strokeWidth="1" opacity="0.7" />
      <line x1={rtl ? 220 : w - 220} y1="70" x2={rtl ? 220 : w - 220} y2={h - 70} stroke={t.gold} strokeWidth="1" strokeDasharray="2 8" strokeLinecap="round" />
      <Value d={d} x={valueX} y={224} size={124} id={id} t={t} />
      <Line text={d.eyebrow ?? "RARE OUD"} x={w / 2 + (rtl ? -80 : 80)} y={104} size={13} fill={t.accent} font={F.enBody} weight={600} spacing="0.42em" lang="en" />
      <Line text={d.headline} x={w / 2 + (rtl ? -80 : 80)} y={168} size={42} fill={t.ink} font={display(d.lang)} lang={d.lang} />
      <Line text={d.subline} x={w / 2 + (rtl ? -80 : 80)} y={212} size={19} fill={t.soft} font={body(d.lang)} lang={d.lang} />
      <CodeChip d={d} x={w / 2 + (rtl ? -80 : 80)} y={282} w={300} t={t} size={22} />
      <Line text={expiryText(d)} x={w / 2 + (rtl ? -80 : 80)} y={326} size={13} fill={t.soft} font={body(d.lang)} lang={d.lang} opacity={0.8} />
      {d.qrUrl ? <Qr text={d.qrUrl} x={qrX - 58} y={h / 2 - 72} size={116} fg={P.ink950} bg={P.sand50} /> : <path d={starPath(qrX, h / 2, 48)} fill="none" stroke={t.gold} strokeWidth="1.6" />}
      <Line text={serialText(d)} x={qrX} y={h / 2 + 92} size={13} fill={t.soft} font={F.enDisplay} weight={600} spacing="0.2em" lang="en" />
    </g>
  );
}

function Seal({ d, id, t }: { d: ArtData; id: string; t: ThemeColors }) {
  const cx = 380;
  const cy = 360;
  const wax = t === THEMES.plum ? P.sand500 : P.plum600;
  const waxDeep = t === THEMES.plum ? P.ink700 : P.plum900;
  const waxInk = t === THEMES.plum ? P.ink950 : P.sand50;
  const pts: string[] = [];
  for (let i = 0; i < 180; i += 1) {
    const a = (Math.PI * 2 * i) / 180;
    const r = 318 + 12 * Math.sin(a * 9) + 7 * Math.sin(a * 5 + 1.2) + 4 * Math.sin(a * 17);
    pts.push(`${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`);
  }
  return (
    <g>
      <defs>
        <radialGradient id={`${id}-wax`} cx="0.38" cy="0.32" r="0.8">
          <stop offset="0" stopColor={wax} />
          <stop offset="0.7" stopColor={wax} stopOpacity="0.92" />
          <stop offset="1" stopColor={waxDeep} />
        </radialGradient>
        <path id={`${id}-arc`} d={`M${cx - 236} ${cy}A236 236 0 0 1 ${cx + 236} ${cy}`} />
      </defs>
      <path d={`M${cx - 150} ${cy + 200}L${cx - 250} ${h(860)}L${cx - 190} ${h(820)}L${cx - 140} ${h(872)}L${cx - 40} ${cy + 240}Z`} fill={t.accent} opacity="0.9" />
      <path d={`M${cx + 150} ${cy + 200}L${cx + 250} ${h(860)}L${cx + 190} ${h(820)}L${cx + 140} ${h(872)}L${cx + 40} ${cy + 240}Z`} fill={t.accent} opacity="0.75" />
      <polygon points={pts.join(" ")} fill={`url(#${id}-wax)`} />
      <circle cx={cx} cy={cy} r="262" fill="none" stroke={waxDeep} strokeWidth="5" opacity="0.45" />
      <circle cx={cx} cy={cy} r="256" fill="none" stroke={waxInk} strokeWidth="1.2" opacity="0.5" />
      <circle cx={cx} cy={cy} r="180" fill="none" stroke={waxInk} strokeWidth="1" opacity="0.35" strokeDasharray="3 7" />
      {d.lang === "en" ? (
        <text fill={waxInk} fontSize="30" style={{ fontFamily: display(d.lang), letterSpacing: "0.08em" }}>
          <textPath href={`#${id}-arc`} startOffset="50%" textAnchor="middle">
            {d.headline || "RARE OUD"}
          </textPath>
        </text>
      ) : (
        // Arabic letters must stay joined: no text on a curve.
        <text x={cx} y={cy - 92} textAnchor="middle" fill={waxInk} fontSize="34" direction="rtl" style={{ fontFamily: display(d.lang) }}>
          {d.headline}
        </text>
      )}
      <path d={starPath(cx, cy - (d.lang === "en" ? 128 : 160), 18)} fill={waxInk} opacity="0.85" />
      <text x={cx} y={cy + 52} textAnchor="middle" fill={waxInk} fontSize={d.valueText.length > 5 ? 52 : 128} direction={d.valueText.length > 5 && d.lang === "ar" ? "rtl" : "ltr"} style={{ fontFamily: d.valueText.length > 5 ? display(d.lang) : num, fontWeight: 600 }}>
        {d.valueText}
      </text>
      <Line text={d.valueLabel} x={cx} y={cy + 100} size={22} fill={waxInk} font={body(d.lang)} weight={600} spacing={d.lang === "en" ? "0.3em" : undefined} lang={d.lang} opacity={0.85} />
      <rect x={cx - 190} y={cy + 380} width="380" height="96" rx="14" fill={t.card} stroke={t.gold} strokeWidth="1.4" />
      <text x={cx} y={cy + 428} textAnchor="middle" fill={t.ink} fontSize="28" direction="ltr" style={{ fontFamily: F.enBody, fontWeight: 700, letterSpacing: "0.14em" }}>
        {d.code}
      </text>
      <Line text={expiryText(d)} x={cx} y={cy + 460} size={13} fill={t.soft} font={body(d.lang)} lang={d.lang} />
    </g>
  );
  function h(v: number) {
    return v - 120;
  }
}

const TEMPLATES = { ticket: Ticket, mihrab: Mihrab, rosette: Rosette, band: Band, seal: Seal };

/** The card alone in its own coordinate space. */
export function CouponCardBody({ d, id }: { d: ArtData; id: string }) {
  const t = THEMES[d.theme];
  const T = TEMPLATES[d.template];
  return (
    <g>
      <Defs id={id} t={t} />
      <T d={d} id={id} t={t} />
    </g>
  );
}

export function CouponCard({ d, id = "cc", className, title }: { d: ArtData; id?: string; className?: string; title?: string }) {
  const { w, h } = CARD_SIZE[d.template];
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 ${w} ${h}`} className={className} role="img" aria-label={title ?? `${d.headline} ${d.valueText} ${d.code}`}>
      <CouponCardBody d={d} id={id} />
    </svg>
  );
}

/** A social/print poster: brand backdrop, the card scaled in, headline and footer. */
export function CouponPoster({ d, format, id = "cp", logoHref = "/brand/logo-mark-small.svg", className }: { d: ArtData; format: PosterFormat; id?: string; logoHref?: string; className?: string }) {
  const t = THEMES[d.theme];
  const { w, h } = POSTER_SIZE[format];
  const card = CARD_SIZE[d.template];
  const banner = format === "banner";
  const rtl = d.lang === "ar";
  const box = banner
    ? { x: rtl ? w * 0.04 : w * 0.42, y: 80, w: w * 0.54, h: h - 160 }
    : format === "story"
      ? { x: 90, y: 560, w: w - 180, h: 980 }
      : { x: 90, y: 330, w: w - 180, h: 590 };
  const s = Math.min(box.w / card.w, box.h / card.h);
  const cx = box.x + (box.w - card.w * s) / 2;
  const cy = box.y + (box.h - card.h * s) / 2;
  const titleX = banner ? (rtl ? w * 0.78 : w * 0.22) : w / 2;
  const site = "rareoud.com";
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 ${w} ${h}`} width={w} height={h} className={className} role="img" aria-label={`${d.headline} ${d.valueText}`}>
      <defs>
        <radialGradient id={`${id}-bg`} cx="0.5" cy={banner ? "0.5" : "0.42"} r="0.85">
          <stop offset="0" stopColor={t.bgB} />
          <stop offset="1" stopColor={t.bgA} />
        </radialGradient>
        <radialGradient id={`${id}-halo`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor={t.accent} stopOpacity="0.3" />
          <stop offset="1" stopColor={t.accent} stopOpacity="0" />
        </radialGradient>
        <filter id={`${id}-shadow`} x="-20%" y="-20%" width="140%" height="150%">
          <feDropShadow dx="0" dy="24" stdDeviation="26" floodColor={P.ink950} floodOpacity={d.theme === "ivory" ? 0.22 : 0.6} />
        </filter>
        <pattern id={`${id}-pat`} width="90" height="90" patternUnits="userSpaceOnUse">
          <path d={starPath(45, 45, 20)} fill="none" stroke={t.pattern} strokeWidth="1" />
          <path d="M0 45H25M65 45H90M45 0V25M45 65V90" stroke={t.pattern} strokeWidth="0.7" />
        </pattern>
      </defs>
      <rect width={w} height={h} fill={`url(#${id}-bg)`} />
      <rect width={w} height={h} fill={`url(#${id}-pat)`} opacity={d.theme === "ivory" ? 0.35 : 0.1} />
      <ellipse cx={cx + (card.w * s) / 2} cy={cy + (card.h * s) / 2} rx={card.w * s * 0.75} ry={card.h * s * 0.75} fill={`url(#${id}-halo)`} />
      <rect x="24" y="24" width={w - 48} height={h - 48} fill="none" stroke={t.gold} strokeWidth="1.2" opacity="0.5" />
      <image href={logoHref} x={titleX - (banner ? 44 : 44)} y={banner ? 150 : 64} width={88} height={88} opacity={d.theme === "ivory" ? 0.9 : 1} style={d.theme === "ivory" ? undefined : { filter: "invert(1) brightness(1.6)" }} />
      <Line text="RARE OUD" x={titleX} y={banner ? 280 : 190} size={banner ? 18 : 20} fill={t.accent} font={F.enBody} weight={600} spacing="0.5em" lang="en" />
      {banner ? (
        <>
          <Line text={d.headline} x={titleX} y={360} size={56} fill={t.ink} font={display(d.lang)} lang={d.lang} />
          <Line text={d.subline} x={titleX} y={414} size={24} fill={t.soft} font={body(d.lang)} lang={d.lang} />
          <Line text={site} x={titleX} y={h - 90} size={18} fill={t.soft} font={F.enBody} weight={600} spacing="0.3em" lang="en" opacity={0.8} />
        </>
      ) : (
        <>
          <Line text={format === "story" ? d.headline : d.subline || (d.lang === "ar" ? "هدية من رير عود" : "A gift from Rare Oud")} x={w / 2} y={format === "story" ? 380 : 268} size={format === "story" ? 78 : 48} fill={t.ink} font={display(d.lang)} lang={d.lang} />
          {format === "story" ? <Line text={d.subline} x={w / 2} y={450} size={32} fill={t.soft} font={body(d.lang)} lang={d.lang} /> : null}
          <Line text={d.lang === "ar" ? "أرسل الكود مع طلبك على واتساب" : "Send the code with your order on WhatsApp"} x={w / 2} y={h - (format === "story" ? 250 : 112)} size={format === "story" ? 32 : 24} fill={t.soft} font={body(d.lang)} lang={d.lang} />
          <Line text={site} x={w / 2} y={h - (format === "story" ? 180 : 64)} size={20} fill={t.accent} font={F.enBody} weight={600} spacing="0.34em" lang="en" />
        </>
      )}
      <g transform={`translate(${cx} ${cy}) scale(${s})`} filter={`url(#${id}-shadow)`}>
        <CouponCardBody d={d} id={`${id}-c`} />
      </g>
    </svg>
  );
}

// ───────────────────────────── from data ─────────────────────────────

export function artFromCampaign(
  c: {
    type: string;
    value: number;
    maxDiscount?: number | null;
    currency: string;
    endsAt: Date | null;
    template: string;
    theme: string;
    headlineAr: string;
    headlineEn: string;
    sublineAr?: string;
    sublineEn?: string;
  },
  code: { code: string; serial?: number | null },
  lang: "ar" | "en",
  qrBase: string | null
): ArtData {
  const ar = lang === "ar";
  const valueText =
    c.type === "free_shipping"
      ? ar
        ? "شحن مجاني"
        : "Free shipping"
      : c.type === "percent"
        ? `${c.value}%`
        : new Intl.NumberFormat("en-US", { style: "currency", currency: c.currency, maximumFractionDigits: 0 }).format(c.value);
  const valueLabel =
    c.type === "free_shipping"
      ? ar
        ? "على طلبك"
        : "ON YOUR ORDER"
      : c.maxDiscount && c.type === "percent"
        ? ar
          ? `خصم حتى ${c.maxDiscount}$`
          : `OFF · UP TO $${c.maxDiscount}`
        : ar
          ? "خصم"
          : "OFF";
  const expiry = c.endsAt
    ? new Intl.DateTimeFormat(ar ? "ar-SY-u-nu-latn" : "en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Damascus" }).format(c.endsAt)
    : null;
  return {
    template: (CARD_SIZE as Record<string, unknown>)[c.template] ? (c.template as CouponTemplate) : "ticket",
    theme: (THEMES as Record<string, unknown>)[c.theme] ? (c.theme as CouponTheme) : "night",
    lang,
    valueText,
    valueLabel,
    headline: (ar ? c.headlineAr : c.headlineEn) || (ar ? "هدية من رير عود" : "A gift from Rare Oud"),
    subline: (ar ? c.sublineAr : c.sublineEn) ?? "",
    code: code.code,
    expiry,
    serial: code.serial ?? null,
    qrUrl: qrBase ? `${qrBase}/lab/c/${encodeURIComponent(code.code)}` : null,
    eyebrow: "RARE OUD · 2027",
  };
}
