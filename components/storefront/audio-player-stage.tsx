"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, m, useReducedMotion } from "motion/react";
import { Pause, Play, Volume2 } from "lucide-react";
import { cn } from "@/lib/utils";

function formatTime(sec: number): string {
  if (!Number.isFinite(sec)) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

/**
 * Luxury product audio stage powered by wavesurfer.js waveform +
 * cinematic play chrome. Falls back to a static meter under reduced motion.
 */
export function AudioPlayerStage({
  src,
  title,
  className,
}: {
  src: string;
  title: string;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const hostRef = useRef<HTMLDivElement>(null);
  const wsRef = useRef<import("wavesurfer.js").default | null>(null);
  const [ready, setReady] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    let cancelled = false;
    let ws: import("wavesurfer.js").default | null = null;

    async function mount() {
      if (!hostRef.current) return;
      const WaveSurfer = (await import("wavesurfer.js")).default;
      if (cancelled || !hostRef.current) return;
      hostRef.current.replaceChildren();
      ws = WaveSurfer.create({
        container: hostRef.current,
        url: src,
        height: 88,
        barWidth: 2,
        barGap: 3,
        barRadius: 2,
        cursorWidth: reduce ? 0 : 2,
        cursorColor: "rgba(244,231,216,0.85)",
        waveColor: "rgba(244,231,216,0.28)",
        progressColor: "rgba(244,231,216,0.92)",
        interact: true,
        dragToSeek: true,
        normalize: true,
      });
      wsRef.current = ws;
      ws.on("ready", () => {
        if (cancelled) return;
        setReady(true);
        setDuration(ws?.getDuration() ?? 0);
      });
      ws.on("play", () => setPlaying(true));
      ws.on("pause", () => setPlaying(false));
      ws.on("finish", () => setPlaying(false));
      ws.on("timeupdate", (t) => setCurrent(t));
    }

    void mount();
    return () => {
      cancelled = true;
      ws?.destroy();
      wsRef.current = null;
    };
  }, [src, reduce]);

  function togglePlay() {
    const ws = wsRef.current;
    if (!ws) return;
    void ws.playPause();
  }

  const progress = duration > 0 ? (current / duration) * 100 : 0;

  return (
    <div
      className={cn(
        "relative flex aspect-[4/5] flex-col justify-between overflow-hidden bg-[radial-gradient(ellipse_at_30%_20%,color-mix(in_srgb,var(--ro-plum-500)_35%,transparent),transparent_55%),linear-gradient(160deg,var(--ro-plum-900),var(--ro-ink-950)_70%)] p-6 text-[var(--ro-sand-50)] md:p-8",
        className
      )}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.14]"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)' opacity='0.45'/%3E%3C/svg%3E\")",
        }}
      />

      <div className="relative z-10 flex items-start justify-between gap-3">
        <span className="inline-flex items-center gap-2 rounded-[var(--ro-r-full)] bg-[color-mix(in_srgb,var(--ro-sand-50)_12%,transparent)] px-3 py-1 text-[0.68rem] font-semibold tracking-wide">
          <Volume2 className="size-3.5" strokeWidth={1.5} aria-hidden />
          AUDIO
        </span>
        <p className="max-w-[60%] truncate text-end text-sm opacity-80">
          <bdi>{title}</bdi>
        </p>
      </div>

      <div className="relative z-10 space-y-5">
        <div
          ref={hostRef}
          className="min-h-[88px] w-full rounded-[var(--ro-r-sm)] bg-[color-mix(in_srgb,var(--ro-ink-950)_28%,transparent)] px-1 py-2"
          aria-hidden={!ready}
        />

        <div className="flex items-center gap-3">
          <m.button
            type="button"
            whileTap={reduce ? undefined : { scale: 0.94 }}
            onClick={togglePlay}
            disabled={!ready}
            className="inline-flex size-14 shrink-0 items-center justify-center rounded-[var(--ro-r-full)] bg-[var(--ro-sand-50)] text-[color:var(--ro-plum-900)] shadow-[var(--ro-e2)] transition-opacity disabled:opacity-50"
            aria-label={playing ? "Pause" : "Play"}
          >
            <AnimatePresence initial={false} mode="wait">
              {playing ? (
                <m.span
                  key="pause"
                  initial={reduce ? false : { scale: 0.6, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={reduce ? undefined : { scale: 0.6, opacity: 0 }}
                >
                  <Pause className="size-5 fill-current" strokeWidth={1.5} aria-hidden />
                </m.span>
              ) : (
                <m.span
                  key="play"
                  initial={reduce ? false : { scale: 0.6, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={reduce ? undefined : { scale: 0.6, opacity: 0 }}
                >
                  <Play className="size-5 fill-current ms-0.5" strokeWidth={1.5} aria-hidden />
                </m.span>
              )}
            </AnimatePresence>
          </m.button>

          <div className="min-w-0 flex-1 space-y-1.5">
            <div
              className="h-1 overflow-hidden rounded-[var(--ro-r-full)] bg-[color-mix(in_srgb,var(--ro-sand-50)_18%,transparent)]"
              aria-hidden
            >
              <span
                className="block h-full bg-[var(--ro-sand-50)] transition-[width] duration-150 ease-out"
                style={{ width: `${Math.max(0, Math.min(100, progress))}%` }}
              />
            </div>
            <p className="font-mono text-[11px] tabular-nums opacity-75">
              <bdi dir="ltr">
                {formatTime(current)} / {formatTime(duration)}
              </bdi>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Compact square tile for thumbnail rails / listing cards — no controls. */
export function AudioThumbTile({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "flex items-center justify-center bg-[color:var(--ro-plum-900)] text-[var(--ro-sand-50)]",
        className
      )}
    >
      <Volume2 className="size-5" strokeWidth={1.5} aria-hidden />
    </div>
  );
}
