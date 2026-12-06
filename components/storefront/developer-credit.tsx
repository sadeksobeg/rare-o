import type { CSSProperties } from "react";

const LETTERS = ["T", "E", "N", "E", "G", "T", "A"];

/** The engineering company's signature: its dotted wordmark, which takes its gold
 * letter by letter on hover or focus. */
export function DeveloperCredit({ newTab }: { newTab: string }) {
  return (
    <a
      href="https://tenegta.com/"
      target="_blank"
      rel="noopener"
      className="ro-credit"
      aria-label={`TENEGTA (${newTab})`}
    >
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
