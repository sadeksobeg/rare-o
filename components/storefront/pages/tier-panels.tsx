"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ArrowUpLeft, ArrowUpRight } from "lucide-react";

const PHOTOS = [
  "/story/photos/oud-pegbox.webp",
  "/story/photos/oud-dark-wall.webp",
  "/story/photos/oud-back-wall.webp",
  "/story/photos/ouds-hanging.webp",
  "/story/photos/hands-strings.webp",
  "/story/photos/ney-oud-still.webp",
];

export type TierPanel = { slug: string; name: string; countText: string; href: string; active: boolean };

/** Catalog interlude: one expanding panel per category; choosing one filters the catalog. */
export function TierPanels({
  panels,
  rtl,
  title,
}: {
  panels: TierPanel[];
  rtl: boolean;
  title: string;
}) {
  const initial = Math.max(0, panels.findIndex((p) => p.active));
  const [open, setOpen] = useState(initial);
  const Arrow = rtl ? ArrowUpLeft : ArrowUpRight;
  if (panels.length === 0) return null;

  return (
    <section aria-label={title} className="ro-bleed ro-story-dark ro-tiers">
      <div className="mx-auto w-full max-w-[1440px] px-5 py-16 md:px-10 md:py-20">
        <p className="ro-story-kicker">{title}</p>
        <ul className="ro-story-tracks mt-8">
          {panels.map((p, i) => (
            <li
              key={p.slug}
              className={`ro-story-track ${open === i ? "is-open" : ""} ${p.active ? "is-current" : ""}`}
              onPointerEnter={() => setOpen(i)}
            >
              <Image src={PHOTOS[i % PHOTOS.length]} alt="" fill sizes="(min-width: 900px) 40vw, 100vw" className="ro-story-track__img object-cover" />
              <span className="ro-story-track__veil" aria-hidden />
              <span className="ro-story-track__n" aria-hidden>
                <bdi dir="ltr">{String(i + 1).padStart(2, "0")}</bdi>
              </span>
              <Link
                href={p.href}
                className="ro-story-track__body ro-tiers__link"
                aria-current={p.active ? "page" : undefined}
                onFocus={() => setOpen(i)}
              >
                <span className="ro-story-track__t">{p.name}</span>
                <span className="ro-story-track__d">
                  {p.countText}
                  <Arrow className="ms-2 inline size-4 align-[-0.15em]" strokeWidth={1.5} aria-hidden />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
