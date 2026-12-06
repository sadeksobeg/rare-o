"use client";

import { useEffect, useRef, useState } from "react";

/** Reading progress bar + table of contents that follows the section in view. */
export function LegalReader({
  sections,
  label,
}: {
  sections: Array<{ id: string; title: string }>;
  label: string;
}) {
  const bar = useRef<HTMLSpanElement>(null);
  const [active, setActive] = useState(sections[0]?.id ?? "");

  useEffect(() => {
    const article = document.querySelector<HTMLElement>("[data-legal-article]");
    if (!article) return;
    let queued = false;
    const onScroll = () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        const r = article.getBoundingClientRect();
        const total = r.height - window.innerHeight * 0.6;
        const p = Math.min(1, Math.max(0, (-r.top + window.innerHeight * 0.3) / Math.max(1, total)));
        if (bar.current) bar.current.style.transform = `scaleX(${p.toFixed(4)})`;
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(e.target.id);
      },
      { rootMargin: "-30% 0px -60% 0px" }
    );
    sections.forEach((s) => {
      const el = document.getElementById(s.id);
      if (el) io.observe(el);
    });
    return () => {
      window.removeEventListener("scroll", onScroll);
      io.disconnect();
    };
  }, [sections]);

  return (
    <>
      <span className="ro-legal__progress" aria-hidden>
        <span ref={bar} />
      </span>
      {sections.length > 1 ? (
        <nav aria-label={label} className="ro-legal__toc">
          <p className="ro-legal__toc-label">{label}</p>
          <ol>
            {sections.map((s, i) => (
              <li key={s.id}>
                <a href={`#${s.id}`} aria-current={active === s.id ? "true" : undefined}>
                  <span className="ro-legal__toc-n" aria-hidden>
                    <bdi dir="ltr">{String(i + 1).padStart(2, "0")}</bdi>
                  </span>
                  {s.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>
      ) : null}
    </>
  );
}
