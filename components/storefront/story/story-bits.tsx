import { Fragment } from "react";
import { cn } from "@/lib/utils";

/** "01 — الخشب" chapter marker; the label is the section heading. */
export function ChapterMark({
  n,
  label,
  id,
  className,
}: {
  n: string;
  label: string;
  id?: string;
  className?: string;
}) {
  return (
    <div className={cn("ro-story-mark", className)}>
      <span className="ro-story-mark__n" aria-hidden>
        <bdi dir="ltr">{n}</bdi>
      </span>
      <span className="ro-story-mark__rule" aria-hidden />
      <h2 id={id} className="ro-story-mark__label">
        {label}
      </h2>
    </div>
  );
}

/** Splits a sentence into word spans for scroll-lit reading. */
export function Words({ text }: { text: string }) {
  const words = text.split(/\s+/);
  return (
    <>
      {words.map((w, i) => (
        <Fragment key={`${w}-${i}`}>
          <span data-word className="ro-story-w">
            {w}
            {i < words.length - 1 ? " " : ""}
          </span>
          {/* phones: a pause in the sentence is a pause on the line */}
          {w.endsWith("…") ? <br className="ro-ph-br" /> : null}
        </Fragment>
      ))}
    </>
  );
}

/** Small line-art rosette used where no verified photo exists. */
export function RosetteMark({ className }: { className?: string }) {
  const rays = Array.from({ length: 12 }, (_, i) => (i * 360) / 12);
  return (
    <svg viewBox="-50 -50 100 100" className={className} aria-hidden>
      <g fill="none" stroke="currentColor" strokeWidth="0.6">
        <circle r="46" />
        <circle r="40" strokeOpacity="0.5" />
        {rays.map((a) => (
          <g key={a} transform={`rotate(${a})`}>
            <path d="M0,-38 Q8,-22 0,-6 Q-8,-22 0,-38Z" />
          </g>
        ))}
        <circle r="6" />
      </g>
    </svg>
  );
}
