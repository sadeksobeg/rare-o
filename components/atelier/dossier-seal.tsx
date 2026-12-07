"use client";

/**
 * Workshop seal — brand mark + order ring. Designed to stamp in on first view.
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
  /** Smaller stamp for hero arch overlay */
  overlay?: boolean;
}) {
  const ring = `${label} · ${orderRef} · RARE OUD · `;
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
          r="66"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
          className="ro-dossier__seal-ring"
        />
        <circle
          cx="70"
          cy="70"
          r="52"
          fill="none"
          stroke="currentColor"
          strokeWidth="0.9"
          opacity="0.55"
        />
        <defs>
          <path
            id="ro-seal-ring"
            d="M70,70 m-58,0 a58,58 0 1,1 116,0 a58,58 0 1,1 -116,0"
          />
        </defs>
        <text
          className="ro-dossier__seal-text"
          fontSize="8.5"
          fill="currentColor"
          letterSpacing="1.2"
        >
          <textPath href="#ro-seal-ring" startOffset="0%">
            {ring.repeat(2)}
          </textPath>
        </text>
      </svg>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        className="ro-dossier__seal-mark"
        src="/brand/logo-mark.svg"
        alt=""
        width={48}
        height={48}
      />
      <span className="ro-dossier__seal-ref" dir="ltr">
        {orderRef.slice(0, 14)}
      </span>
    </div>
  );
}
