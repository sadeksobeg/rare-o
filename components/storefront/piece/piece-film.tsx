"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play, Volume2, VolumeX } from "lucide-react";
import type { PieceCopy } from "@/lib/storefront/piece-copy";

/** The video grows from a window to the whole screen as it is reached; it plays only while seen. */
export function PieceFilm({ src, poster, copy }: { src: string; poster: string | null; copy: PieceCopy }) {
  const root = useRef<HTMLElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  const held = useRef(false);

  useEffect(() => {
    const el = root.current;
    const v = video.current;
    if (!el || !v) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e!.isIntersecting && !held.current && !calm) void v.play().catch(() => {});
        else if (!e!.isIntersecting) v.pause();
      },
      { threshold: 0.35 }
    );
    io.observe(v);
    let raf = 0;
    const size = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const run = Math.max(1, r.height - window.innerHeight);
      const p = calm ? 1 : Math.min(1, Math.max(0, (window.innerHeight * 0.7 - r.top) / (run + window.innerHeight * 0.4)));
      el.style.setProperty("--p", p.toFixed(4));
    };
    const onScroll = () => {
      raf ||= requestAnimationFrame(size);
    };
    size();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <section ref={root} className="ro-pc-film ro-story-dark" aria-label={copy.film}>
      <div className="ro-pc-film__stage">
        <div className="ro-pc-film__frame">
          <video
            ref={video}
            src={src}
            poster={poster ?? undefined}
            muted={muted}
            loop
            playsInline
            preload="none"
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
          />
        </div>
        <div className="ro-pc-film__ctl">
          <button
            type="button"
            aria-label={playing ? copy.pause : copy.play}
            onClick={() => {
              const v = video.current;
              if (!v) return;
              held.current = playing;
              if (playing) v.pause();
              else void v.play().catch(() => {});
            }}
          >
            {playing ? <Pause className="size-5" strokeWidth={1.5} aria-hidden /> : <Play className="size-5" strokeWidth={1.5} aria-hidden />}
          </button>
          <button type="button" aria-pressed={!muted} aria-label={muted ? copy.unmute : copy.mute} onClick={() => setMuted((m) => !m)}>
            {muted ? <VolumeX className="size-5" strokeWidth={1.5} aria-hidden /> : <Volume2 className="size-5" strokeWidth={1.5} aria-hidden />}
          </button>
        </div>
      </div>
    </section>
  );
}
