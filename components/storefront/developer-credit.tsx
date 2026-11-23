import type { CSSProperties } from "react";
import { ArrowUpRight } from "lucide-react";

const LETTERS = ["T", "E", "N", "E", "G", "T", "A"];

/**
 * The studio's signature: the dotted wordmark strung on a line that carries a
 * light from letter to letter. Transform and opacity only.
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
      <span className="ro-credit__label" aria-hidden>
        {label}
      </span>
      <span className="ro-credit__mark" dir="ltr" aria-hidden>
        <span className="ro-credit__word">
          {LETTERS.map((l, i) => (
            <span key={i} className="ro-credit__cell" style={{ "--i": i } as CSSProperties}>
              <b>{l}</b>
              {i < LETTERS.length - 1 ? <i /> : null}
            </span>
          ))}
        </span>
        <ArrowUpRight className="ro-credit__arrow" strokeWidth={1.5} />
        <span className="ro-credit__string">
          <span />
        </span>
      </span>
    </a>
  );
}
