import { starPath } from "@/components/coupons/coupon-art";

/**
 * A RARE OUD treasure chest, drawn from the brand: lacquered wood, brass,
 * mother-of-pearl, the eight-point star and the house mark as the lock.
 * Two layers (body + lid) so the lid can open in real 3D (see newyear-lab.css).
 * All colours are token variables set by the theme class (.ch-shamsiya …).
 */
export type ChestTheme = "shamsiya" | "pearl" | "cedar";

function Defs({ id, theme }: { id: string; theme: ChestTheme }) {
  return (
    <defs>
      <linearGradient id={`${id}-wood`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" style={{ stopColor: "var(--ch-a)" }} />
        <stop offset="1" style={{ stopColor: "var(--ch-b)" }} />
      </linearGradient>
      <linearGradient id={`${id}-brass`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" style={{ stopColor: "var(--sand-200)" }} />
        <stop offset="0.35" style={{ stopColor: "var(--ch-trim)" }} />
        <stop offset="0.7" style={{ stopColor: "var(--ch-trim-deep)" }} />
        <stop offset="1" style={{ stopColor: "var(--ch-trim)" }} />
      </linearGradient>
      <radialGradient id={`${id}-gem`} cx="0.35" cy="0.3" r="0.8">
        <stop offset="0" style={{ stopColor: "var(--sand-50)" }} />
        <stop offset="0.45" style={{ stopColor: "var(--ch-gem)" }} />
        <stop offset="1" style={{ stopColor: "var(--ink-950)" }} />
      </radialGradient>
      <linearGradient id={`${id}-shade`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" style={{ stopColor: "var(--ink-950)", stopOpacity: 0.6 }} />
        <stop offset="0.22" style={{ stopColor: "var(--ink-950)", stopOpacity: 0 }} />
        <stop offset="0.5" style={{ stopColor: "var(--sand-50)", stopOpacity: 0.1 }} />
        <stop offset="0.78" style={{ stopColor: "var(--ink-950)", stopOpacity: 0 }} />
        <stop offset="1" style={{ stopColor: "var(--ink-950)", stopOpacity: 0.6 }} />
      </linearGradient>
      <linearGradient id={`${id}-floor`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0.55" style={{ stopColor: "var(--ink-950)", stopOpacity: 0 }} />
        <stop offset="1" style={{ stopColor: "var(--ink-950)", stopOpacity: 0.55 }} />
      </linearGradient>
      {theme === "shamsiya" ? (
        <pattern id={`${id}-inlay`} width="26" height="26" patternUnits="userSpaceOnUse">
          <path d={starPath(13, 13, 9)} fill="none" style={{ stroke: "var(--ch-trim)" }} strokeWidth="1" opacity="0.9" />
          <path d={starPath(13, 13, 3.2)} style={{ fill: "var(--sand-200)" }} opacity="0.85" />
          <path d="M0 13H4M22 13H26M13 0V4M13 22V26" style={{ stroke: "var(--ch-trim)" }} strokeWidth="1" opacity="0.6" />
        </pattern>
      ) : theme === "pearl" ? (
        <pattern id={`${id}-inlay`} width="22" height="22" patternUnits="userSpaceOnUse">
          <path d="M11 2L20 11L11 20L2 11Z" fill="none" style={{ stroke: "var(--ch-pearl)" }} strokeWidth="1" opacity="0.7" />
          <path d="M11 7L15 11L11 15L7 11Z" style={{ fill: "var(--ch-pearl)" }} opacity="0.9" />
          <circle cx="0" cy="0" r="1.6" style={{ fill: "var(--plum-100)" }} />
          <circle cx="22" cy="22" r="1.6" style={{ fill: "var(--plum-100)" }} />
        </pattern>
      ) : (
        <pattern id={`${id}-inlay`} width="40" height="24" patternUnits="userSpaceOnUse">
          <path d="M0 12C6 2 14 2 20 12S34 22 40 12" fill="none" style={{ stroke: "var(--ch-trim)" }} strokeWidth="1.3" opacity="0.95" />
          <path d="M0 12C6 22 14 22 20 12S34 2 40 12" fill="none" style={{ stroke: "var(--sand-200)" }} strokeWidth="0.8" opacity="0.55" />
          <circle cx="20" cy="12" r="2" style={{ fill: "var(--ch-trim)" }} />
        </pattern>
      )}
      <mask id={`${id}-mark`} style={{ maskType: "alpha" }}>
        <image href="/brand/logo-mark.svg" x="132" y="108" width="36" height="36" />
      </mask>
    </defs>
  );
}

function Rivets({ xs, y }: { xs: number[]; y: number }) {
  return (
    <>
      {xs.map((x) => (
        <circle key={x} cx={x} cy={y} r="2.4" style={{ fill: "var(--sand-200)" }} opacity="0.9" />
      ))}
    </>
  );
}

export function TreasureChest({ id, theme }: { id: string; theme: ChestTheme }) {
  return (
    <span className={`ch ch-${theme}`}>
      <span className="ch-light" aria-hidden />
      <span className="ch-rays" aria-hidden />

      {/* Body ----------------------------------------------------------- */}
      <svg className="ch-body" viewBox="0 100 300 170" aria-hidden>
        <Defs id={`${id}b`} theme={theme} />
        <ellipse cx="150" cy="262" rx="132" ry="7" style={{ fill: "var(--ink-950)" }} opacity="0.7" />
        <rect x="18" y="104" width="264" height="146" rx="10" fill={`url(#${id}b-wood)`} />
        {[150, 178, 206].map((y) => (
          <path key={y} d={`M20 ${y}H280`} style={{ stroke: "var(--ink-950)" }} strokeWidth="1" opacity="0.3" />
        ))}
        {/* Velvet mouth: seen only when the lid is up. */}
        <rect className="ch-mouth" x="24" y="100" width="252" height="14" rx="4" style={{ fill: "var(--plum-900)" }} />
        <rect x="46" y="134" width="208" height="88" rx="6" fill={`url(#${id}b-inlay)`} />
        <rect x="46" y="134" width="208" height="88" rx="6" fill="none" stroke={`url(#${id}b-brass)`} strokeWidth="2" />
        <rect x="52" y="140" width="196" height="76" rx="4" fill="none" style={{ stroke: "var(--ch-trim)" }} strokeWidth="0.8" opacity="0.6" />
        {[56, 230].map((x) => (
          <g key={x}>
            <rect x={x} y="104" width="14" height="132" fill={`url(#${id}b-brass)`} />
            <Rivets xs={[x + 7]} y={120} />
            <Rivets xs={[x + 7]} y={226} />
          </g>
        ))}
        {[
          "M18 128V114Q18 104 28 104H42",
          "M282 128V114Q282 104 272 104H258",
          "M18 222V240Q18 250 28 250H42",
          "M282 222V240Q282 250 272 250H258",
        ].map((d) => (
          <path key={d} d={d} fill="none" stroke={`url(#${id}b-brass)`} strokeWidth="7" strokeLinecap="round" />
        ))}
        <rect x="18" y="104" width="264" height="146" rx="10" fill={`url(#${id}b-shade)`} />
        <rect x="18" y="104" width="264" height="146" rx="10" fill={`url(#${id}b-floor)`} />
        <rect x="10" y="238" width="280" height="18" rx="6" fill={`url(#${id}b-brass)`} />
        <rect x="10" y="238" width="280" height="4" rx="2" style={{ fill: "var(--sand-50)" }} opacity="0.35" />
        {/* The lock: a brass shield carrying the house mark. */}
        <path d="M122 104H178V140Q178 162 150 172Q122 162 122 140Z" fill={`url(#${id}b-brass)`} />
        <path d="M128 108H172V139Q172 157 150 165Q128 157 128 139Z" style={{ fill: "var(--ch-b)" }} />
        <rect x="128" y="104" width="44" height="44" style={{ fill: "var(--ch-trim)" }} mask={`url(#${id}b-mark)`} />
        <path d="M150 148a4 4 0 0 1 2.4 7.2l1.6 6h-8l1.6-6A4 4 0 0 1 150 148z" style={{ fill: "var(--ink-950)" }} opacity="0.85" />
        <rect className="ch-sheen" x="-120" y="100" width="70" height="160" style={{ fill: "var(--sand-50)" }} opacity="0" />
      </svg>

      {/* Lid (front face + velvet underside) ----------------------------- */}
      <span className="ch-lid">
        <svg className="ch-lid-front" viewBox="0 0 300 116" aria-hidden>
          <Defs id={`${id}l`} theme={theme} />
          <clipPath id={`${id}-dome`}>
            <path d="M16 116V72Q16 22 150 12Q284 22 284 72V116Z" />
          </clipPath>
          <path d="M16 116V72Q16 22 150 12Q284 22 284 72V116Z" fill={`url(#${id}l-wood)`} />
          <g clipPath={`url(#${id}-dome)`}>

            <path d="M40 116V80Q40 44 150 36Q260 44 260 80V116" fill="none" stroke={`url(#${id}l-inlay)`} strokeWidth="18" />
            <rect x="56" y="0" width="14" height="116" fill={`url(#${id}l-brass)`} />
            <rect x="230" y="0" width="14" height="116" fill={`url(#${id}l-brass)`} />
            <rect x="0" y="0" width="300" height="116" fill={`url(#${id}l-shade)`} />
            <path d="M44 64Q150 20 256 64" fill="none" style={{ stroke: "var(--sand-50)" }} strokeWidth="5" strokeLinecap="round" opacity="0.16" />
            <path d="M70 52Q150 26 230 52" fill="none" style={{ stroke: "var(--sand-50)" }} strokeWidth="2" strokeLinecap="round" opacity="0.3" />
          </g>
          <path d="M16 116V72Q16 22 150 12Q284 22 284 72V116" fill="none" stroke={`url(#${id}l-brass)`} strokeWidth="3" />
          <rect x="12" y="98" width="276" height="18" rx="5" fill={`url(#${id}l-brass)`} />
          <rect x="12" y="98" width="276" height="4" rx="2" style={{ fill: "var(--sand-50)" }} opacity="0.4" />
          {/* Crest and three gems: the rarities waiting inside. */}
          <path d={starPath(150, 50, 21)} fill={`url(#${id}l-brass)`} />
          <path d={starPath(150, 50, 12)} style={{ fill: "var(--ch-b)" }} />
          <circle cx="150" cy="50" r="6" fill={`url(#${id}l-gem)`} />
          {[110, 190].map((x) => (
            <circle key={x} cx={x} cy="107" r="5" fill={`url(#${id}l-gem)`} />
          ))}
          <circle cx="150" cy="107" r="6.5" fill={`url(#${id}l-gem)`} />
        </svg>
        <span className="ch-lid-back" aria-hidden />
      </span>
    </span>
  );
}
