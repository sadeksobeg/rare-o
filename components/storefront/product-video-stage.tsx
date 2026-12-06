"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, m, useReducedMotion } from "motion/react";
import { Pause, Play, Volume2, VolumeX } from "lucide-react";
import { cn } from "@/lib/utils";

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

/** Cinematic product video stage — custom chrome, scrub, mute; no raw browser chrome. */
export function ProductVideoStage({
  src,
  poster,
  title,
  playLabel,
  pauseLabel,
  className,
}: {
  src: string;
  poster?: string | null;
  title: string;
  playLabel: string;
  pauseLabel: string;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLVideoElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(0);
  const [scrubbing, setScrubbing] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const onMeta = () => setDuration(el.duration || 0);
    const onTime = () => {
      if (scrubbing) return;
      setCurrent(el.currentTime);
      if (el.duration) setDuration(el.duration);
    };
    const onEnd = () => setPlaying(false);
    const onPlay = () => setPlaying(true);
    const onPause = () => setPlaying(false);
    el.addEventListener("loadedmetadata", onMeta);
    el.addEventListener("timeupdate", onTime);
    el.addEventListener("ended", onEnd);
    el.addEventListener("play", onPlay);
    el.addEventListener("pause", onPause);
    return () => {
      el.removeEventListener("loadedmetadata", onMeta);
      el.removeEventListener("timeupdate", onTime);
      el.removeEventListener("ended", onEnd);
      el.removeEventListener("play", onPlay);
      el.removeEventListener("pause", onPause);
    };
  }, [src, scrubbing]);

  function toggle() {
    const el = ref.current;
    if (!el) return;
    if (el.paused) {
      void el.play();
    } else {
      el.pause();
    }
  }

  function toggleMute() {
    const el = ref.current;
    if (!el) return;
    el.muted = !el.muted;
    setMuted(el.muted);
  }

  function seekFromClientX(clientX: number) {
    const el = ref.current;
    const track = trackRef.current;
    if (!el || !track || !el.duration) return;
    const rect = track.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const next = ratio * el.duration;
    el.currentTime = next;
    setCurrent(next);
  }

  function onTrackPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    e.preventDefault();
    e.stopPropagation();
    setScrubbing(true);
    seekFromClientX(e.clientX);
    const target = e.currentTarget;
    target.setPointerCapture(e.pointerId);
  }

  function onTrackPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!scrubbing) return;
    seekFromClientX(e.clientX);
  }

  function onTrackPointerUp(e: React.PointerEvent<HTMLDivElement>) {
    if (!scrubbing) return;
    setScrubbing(false);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
  }

  const progress = duration > 0 ? current / duration : 0;

  return (
    <div
      className={cn(
        "group relative aspect-[4/5] w-full overflow-hidden bg-[var(--ro-ink-950)]",
        className
      )}
    >
      <video
        ref={ref}
        src={src}
        poster={poster ?? undefined}
        className="absolute inset-0 size-full object-cover"
        playsInline
        preload="metadata"
        aria-label={title}
        onClick={toggle}
      />

      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_42%,color-mix(in_srgb,var(--ro-ink-950)_55%,transparent)_100%)]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-[color-mix(in_srgb,var(--ro-ink-950)_78%,transparent)] via-[color-mix(in_srgb,var(--ro-ink-950)_35%,transparent)] to-transparent"
      />

      <AnimatePresence initial={false}>
        {!playing ? (
          <m.button
            key="play"
            type="button"
            aria-label={playLabel}
            onClick={toggle}
            initial={reduce ? false : { opacity: 0, scale: 0.88 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={reduce ? undefined : { opacity: 0, scale: 0.92 }}
            transition={{ duration: reduce ? 0.12 : 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-0 z-10 flex items-center justify-center bg-[color-mix(in_srgb,var(--ro-ink-950)_28%,transparent)] focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--ro-focus)]"
          >
            <span className="relative inline-flex size-16 items-center justify-center rounded-[var(--ro-r-full)] bg-ro-canvas text-ro-ink shadow-[var(--ro-e2)] transition-transform duration-[var(--ro-dur-fast)] active:scale-[0.96] md:size-[4.5rem]">
              {!reduce ? (
                <span
                  aria-hidden
                  className="absolute inset-0 animate-ping rounded-[inherit] bg-ro-canvas/35"
                  style={{ animationDuration: "1.8s" }}
                />
              ) : null}
              <Play
                className="relative ms-0.5 size-7 fill-current md:size-8"
                strokeWidth={1.5}
                aria-hidden
              />
            </span>
          </m.button>
        ) : null}
      </AnimatePresence>

      <div
        className={cn(
          "absolute inset-x-0 bottom-0 z-20 flex flex-col gap-3 p-4 transition-opacity duration-[var(--ro-dur-fast)] md:p-5",
          playing
            ? "opacity-0 group-hover:opacity-100 focus-within:opacity-100"
            : "opacity-100"
        )}
      >
        <div className="flex items-center gap-2">
          {playing ? (
            <button
              type="button"
              aria-label={pauseLabel}
              onClick={toggle}
              className="inline-flex size-11 shrink-0 items-center justify-center rounded-[var(--ro-r-full)] bg-ro-canvas/90 text-ro-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ro-focus)]"
            >
              <Pause className="size-4 fill-current" strokeWidth={1.5} aria-hidden />
            </button>
          ) : null}
          <button
            type="button"
            aria-label={muted ? "Unmute" : "Mute"}
            onClick={toggleMute}
            className="inline-flex size-11 shrink-0 items-center justify-center rounded-[var(--ro-r-full)] bg-[color-mix(in_srgb,var(--ro-canvas)_18%,transparent)] text-[var(--ro-sand-50)] backdrop-blur-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ro-focus)]"
          >
            {muted ? (
              <VolumeX className="size-4" strokeWidth={1.5} aria-hidden />
            ) : (
              <Volume2 className="size-4" strokeWidth={1.5} aria-hidden />
            )}
          </button>
          <p className="ms-auto font-mono text-[11px] tabular-nums text-[var(--ro-sand-50)]/80">
            <bdi dir="ltr">
              {formatTime(current)} / {formatTime(duration)}
            </bdi>
          </p>
        </div>

        <div
          ref={trackRef}
          role="slider"
          aria-label="Seek"
          aria-valuemin={0}
          aria-valuemax={Math.round(duration)}
          aria-valuenow={Math.round(current)}
          tabIndex={0}
          className="group/track relative h-5 cursor-pointer touch-none"
          onPointerDown={onTrackPointerDown}
          onPointerMove={onTrackPointerMove}
          onPointerUp={onTrackPointerUp}
          onPointerCancel={onTrackPointerUp}
          onKeyDown={(e) => {
            const el = ref.current;
            if (!el || !el.duration) return;
            const step = e.shiftKey ? 5 : 2;
            if (e.key === "ArrowRight" || e.key === "ArrowUp") {
              e.preventDefault();
              el.currentTime = Math.min(el.duration, el.currentTime + step);
              setCurrent(el.currentTime);
            } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
              e.preventDefault();
              el.currentTime = Math.max(0, el.currentTime - step);
              setCurrent(el.currentTime);
            }
          }}
        >
          <span
            aria-hidden
            className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-[var(--ro-r-full)] bg-[color-mix(in_srgb,var(--ro-canvas)_22%,transparent)] transition-[height] group-hover/track:h-1.5"
          />
          <span
            aria-hidden
            className="absolute start-0 top-1/2 h-1 -translate-y-1/2 rounded-[var(--ro-r-full)] bg-[var(--ro-plum-500)] transition-[height,width] group-hover/track:h-1.5"
            style={{ width: `${Math.max(0, Math.min(100, progress * 100))}%` }}
          />
          <span
            aria-hidden
            className="absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--ro-sand-50)] opacity-0 shadow-[var(--ro-e1)] transition-opacity group-hover/track:opacity-100"
            style={{ insetInlineStart: `${Math.max(0, Math.min(100, progress * 100))}%` }}
          />
        </div>
      </div>
    </div>
  );
}
