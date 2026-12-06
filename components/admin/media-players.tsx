"use client";

import { Pause, Play, Volume2 } from "lucide-react";
import { m } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { useMotion } from "@/components/motion";
import { cn } from "@/lib/utils";

/** Polished video tile — custom play overlay, no raw browser chrome until play. */
export function StudioVideoPlayer({
  src,
  poster,
  className,
}: {
  src: string;
  poster?: string | null;
  className?: string;
}) {
  const { lite } = useMotion();
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const onTime = () => {
      if (!el.duration) return;
      setProgress(el.currentTime / el.duration);
    };
    const onEnd = () => setPlaying(false);
    el.addEventListener("timeupdate", onTime);
    el.addEventListener("ended", onEnd);
    return () => {
      el.removeEventListener("timeupdate", onTime);
      el.removeEventListener("ended", onEnd);
    };
  }, []);

  function toggle() {
    const el = ref.current;
    if (!el) return;
    if (el.paused) {
      void el.play();
      setPlaying(true);
    } else {
      el.pause();
      setPlaying(false);
    }
  }

  return (
    <div
      className={cn(
        "group relative aspect-video overflow-hidden rounded-[16px] bg-[color:var(--rad-surface3)]",
        className
      )}
    >
      <video
        ref={ref}
        src={src}
        poster={poster ?? undefined}
        className="size-full object-cover"
        playsInline
        preload="metadata"
        onClick={toggle}
      />
      <m.button
        type="button"
        onClick={toggle}
        aria-label={playing ? "إيقاف" : "تشغيل"}
        initial={false}
        animate={{ opacity: playing ? 0 : 1, scale: playing ? 0.9 : 1 }}
        transition={{ duration: lite ? 0.12 : 0.28 }}
        className="absolute inset-0 flex items-center justify-center bg-[color-mix(in_srgb,black_28%,transparent)] transition-opacity group-hover:opacity-100"
        style={{ pointerEvents: playing ? "none" : "auto" }}
      >
        <span className="flex size-14 items-center justify-center rounded-full bg-[color:var(--rad-ac)] text-white shadow-lg">
          <Play className="ms-0.5 size-6" strokeWidth={1.5} fill="currentColor" aria-hidden />
        </span>
      </m.button>
      {playing ? (
        <button
          type="button"
          onClick={toggle}
          className="absolute inset-0"
          aria-label="إيقاف"
        />
      ) : null}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1 bg-black/30">
        <div
          className="h-full bg-[color:var(--rad-ac)] transition-[width] duration-150"
          style={{ width: `${Math.round(progress * 100)}%` }}
        />
      </div>
      {playing ? (
        <button
          type="button"
          onClick={toggle}
          className="absolute end-3 top-3 flex size-9 items-center justify-center rounded-full bg-black/45 text-white opacity-0 transition-opacity group-hover:opacity-100"
          aria-label="إيقاف"
        >
          <Pause className="size-4" strokeWidth={1.5} aria-hidden />
        </button>
      ) : null}
    </div>
  );
}

/** Animated audio player — bars pulse while playing. */
export function StudioAudioPlayer({
  src,
  label,
  className,
}: {
  src: string;
  label?: string;
  className?: string;
}) {
  const { lite } = useMotion();
  const ref = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const onTime = () => {
      if (!el.duration) return;
      setProgress(el.currentTime / el.duration);
    };
    const onEnd = () => setPlaying(false);
    el.addEventListener("timeupdate", onTime);
    el.addEventListener("ended", onEnd);
    return () => {
      el.removeEventListener("timeupdate", onTime);
      el.removeEventListener("ended", onEnd);
    };
  }, []);

  function toggle() {
    const el = ref.current;
    if (!el) return;
    if (el.paused) {
      void el.play();
      setPlaying(true);
    } else {
      el.pause();
      setPlaying(false);
    }
  }

  const bars = [0.35, 0.7, 0.45, 0.9, 0.55, 0.75, 0.4, 0.85];

  return (
    <div
      className={cn(
        "relative flex items-center gap-3 overflow-hidden rounded-[16px] border p-3.5",
        className
      )}
      style={{
        borderColor: "color-mix(in srgb, var(--rad-ac) 35%, var(--rad-bd))",
        background:
          "linear-gradient(135deg, color-mix(in srgb, var(--rad-ac) 12%, var(--rad-surface)), var(--rad-surface))",
      }}
    >
      <audio ref={ref} src={src} preload="metadata" />
      <button
        type="button"
        onClick={toggle}
        className="flex size-12 shrink-0 items-center justify-center rounded-full bg-[color:var(--rad-ac)] text-white shadow-md transition-transform active:scale-95"
        aria-label={playing ? "إيقاف" : "تشغيل"}
      >
        {playing ? (
          <Pause className="size-5" strokeWidth={1.5} aria-hidden />
        ) : (
          <Play className="ms-0.5 size-5" strokeWidth={1.5} fill="currentColor" aria-hidden />
        )}
      </button>
      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex items-center gap-2">
          <Volume2 className="size-4 shrink-0 text-[color:var(--rad-ac)]" strokeWidth={1.5} aria-hidden />
          <p className="truncate text-sm font-semibold text-[color:var(--rad-tx)]">
            {label ?? "عينة صوتية"}
          </p>
        </div>
        <div className="flex h-8 items-end gap-1" aria-hidden>
          {bars.map((h, i) => (
            <m.span
              key={i}
              className="w-1.5 rounded-full bg-[color:var(--rad-ac)]"
              style={{ height: `${h * 100}%`, originY: 1 }}
              animate={
                lite
                  ? { scaleY: 1 }
                  : playing
                    ? { scaleY: [0.35, 1, 0.45, 0.9, 0.5] }
                    : { scaleY: 0.4 }
              }
              transition={
                playing && !lite
                  ? {
                      duration: 0.9 + i * 0.05,
                      repeat: Infinity,
                      ease: "easeInOut",
                      delay: i * 0.04,
                    }
                  : { duration: 0.2 }
              }
            />
          ))}
        </div>
        <div className="h-1 overflow-hidden rounded-full bg-[color:var(--rad-surface3)]">
          <div
            className="h-full rounded-full bg-[color:var(--rad-ac)] transition-[width] duration-150"
            style={{ width: `${Math.round(progress * 100)}%` }}
          />
        </div>
      </div>
    </div>
  );
}
