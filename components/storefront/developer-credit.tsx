import type { CSSProperties } from "react";

const LETTERS = ["T", "E", "N", "E", "G", "T", "A"];

/**
 * The engineering company's signature. Quiet at rest: a hairline, a small label and the
 * dotted wordmark. On hover or focus the mark takes its gold letter by
 * letter and the label turns over to the address.
 */
export function DeveloperCredit({ label, newTab }: { label: string; newTab: string }) {
  return (
    <a
      href="https://tenegta.com/"
      target="_blank"
      rel="noopener"
      className="ro-credit"
      aria-label={`${label} TENEGTA (${newTab})`}
    >
      <span className="ro-credit__roll" aria-hidden>
        <span>{label}</span>
        <span dir="ltr">tenegta.com</span>
      </span>
      <span className="ro-credit__rule" aria-hidden />
      <span className="ro-credit__mark" dir="ltr" aria-hidden>
        {LETTERS.map((l, i) => (
          <span key={i} style={{ "--i": i } as CSSProperties}>
            {l}
            {i < LETTERS.length - 1 ? <i /> : null}
          </span>
        ))}
      </span>
    </a>
  );
}
