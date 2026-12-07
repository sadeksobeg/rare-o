"use client";

/**
 * Workshop seal — ink stamp with brand mark. Used above the agreement title.
 */
export function DossierSeal({
  label,
  orderRef,
  stamped,
  overlay,
}: {
  label: string;
  orderRef: string;
  stamped?: boolean;
  /** Compact stamp for certificate header */
  overlay?: boolean;
}) {
  const ring = `${label} · ${orderRef} · `;
  return (
    <div
      className={`ro-dossier__seal${overlay ? " ro-dossier__seal--overlay" : ""}`}
      data-stamped={stamped ? "1" : undefined}
      role="img"
      aria-label={`${label} — ${orderRef}`}
    >
      <svg className="ro-dossier__seal-svg" viewBox="0 0 140 140" aria-hidden>
        <circle
          cx="70"
          cy="70"
          r="67"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
        />
        <circle
          cx="70"
          cy="70"
          r="58"
          fill="none"
          stroke="currentColor"
          strokeWidth="0.85"
          opacity="0.7"
        />
        <defs>
          <path
            id="ro-seal-ring"
            d="M70,70 m-54,0 a54,54 0 1,1 108,0 a54,54 0 1,1 -108,0"
          />
        </defs>
        <text
          className="ro-dossier__seal-text"
          fontSize="9"
          fill="currentColor"
        >
          <textPath href="#ro-seal-ring" startOffset="0%">
            {ring.repeat(3)}
          </textPath>
        </text>
      </svg>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        className="ro-dossier__seal-mark"
        src="/brand/logo-mark.svg"
        alt=""
        width={52}
        height={52}
      />
      <span className="ro-dossier__seal-ref" dir="ltr">
        {orderRef}
      </span>
    </div>
  );
}
