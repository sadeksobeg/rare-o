"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { MessageCircle } from "lucide-react";

/**
 * Contact: a sealed envelope. Hover / focus — or simply arriving on a phone —
 * lifts the flap, breaks the seal and slides the letter up with the WhatsApp link.
 */
export function ContactEnvelope({
  title,
  letter,
  cta,
  waHref,
  missing,
  facts,
}: {
  title: string;
  letter: string;
  cta: string;
  waHref: string | null;
  missing: string;
  facts: Array<{ k: string; v: string }>;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      setOpen(true);
      return;
    }
    let t = 0;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) t = window.setTimeout(() => setOpen(true), 700);
      },
      { threshold: 0.55 }
    );
    io.observe(el);
    return () => {
      io.disconnect();
      window.clearTimeout(t);
    };
  }, []);

  return (
    <section aria-label={title} className="ro-bleed ro-story-dark ro-contact">
      <div className="ro-contact__ambient" aria-hidden>
        <Image src="/story/photos/seal-envelopes.webp" alt="" fill sizes="100vw" className="object-cover" />
      </div>
      <div className="relative mx-auto grid w-full max-w-[1440px] items-center gap-14 px-5 py-20 md:grid-cols-12 md:px-10 md:py-28">
        <div className="md:col-span-5">
          <p className="ro-story-kicker">{title}</p>
          <dl className="mt-10 space-y-10">
            {facts.map((f) => (
              <div key={f.k}>
                <dt className="ro-contact__k">{f.k}</dt>
                <dd className="ro-contact__v">{f.v}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="flex justify-center md:col-span-6 md:col-start-7">
          <div
            ref={ref}
            className={`ro-envelope ${open ? "is-open" : ""}`}
            onPointerEnter={() => setOpen(true)}
            onFocus={() => setOpen(true)}
          >
            <div className="ro-envelope__back" aria-hidden />
            <div className="ro-envelope__letter">
              <p className="ro-envelope__text">{letter}</p>
              {waHref ? (
                <a href={waHref} className="ro-story-btn ro-envelope__cta" target="_blank" rel="noopener noreferrer">
                  <MessageCircle className="size-4" strokeWidth={1.5} aria-hidden />
                  {cta}
                </a>
              ) : (
                <p className="ro-envelope__missing" role="note">
                  {missing}
                </p>
              )}
            </div>
            <div className="ro-envelope__front" aria-hidden />
            <div className="ro-envelope__flap" aria-hidden>
              <span className="ro-envelope__seal">
                <Image src="/brand/logo-mark.svg" alt="" width={30} height={30} />
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
