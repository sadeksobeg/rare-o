"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import {
  AnimatePresence,
  LayoutGroup,
  m,
  useReducedMotion,
} from "motion/react";
import {
  ChevronLeft,
  ChevronRight,
  Expand,
  Image as ImageIcon,
  Play,
  Volume2,
  X,
} from "lucide-react";
import {
  AudioPlayerStage,
  AudioThumbTile,
} from "@/components/storefront/audio-player-stage";
import { MaterialPlate } from "@/components/storefront/material-plate";
import type { MediaItem } from "@/components/storefront/product-media";
import { ProductVideoStage } from "@/components/storefront/product-video-stage";
import { ProductZoomStage } from "@/components/storefront/product-zoom-stage";
import { RoImage } from "@/components/ui/ro-image";
import { cn } from "@/lib/utils";

export type ProductGalleryLabels = {
  gallery: string;
  showImage: string;
  enlarge: string;
  prev: string;
  next: string;
  close: string;
  counter: string;
  photo?: string;
  video?: string;
  audio?: string;
  playVideo?: string;
  pauseVideo?: string;
  listen?: string;
};

function fill(template: string, values: Record<string, string | number>) {
  return Object.entries(values).reduce(
    (out, [key, value]) => out.replaceAll(`{${key}}`, String(value)),
    template
  );
}

function isRtl() {
  return document.documentElement.dir === "rtl";
}

function mediaKind(img: MediaItem): "image" | "video" | "audio" {
  if (img.kind === "video") return "video";
  if (img.kind === "audio") return "audio";
  return "image";
}

function firstImagePoster(images: MediaItem[]): string | null {
  return images.find((i) => mediaKind(i) === "image")?.path ?? null;
}

/**
 * World-class PDP media theater: cinematic stage, kind-aware thumbs,
 * custom video/audio, loupe zoom, and fullscreen lightbox with filmstrip.
 */
export function ProductGallery({
  images,
  plateCaption,
  labels,
  priority = false,
  className,
}: {
  images: MediaItem[];
  plateCaption: string;
  labels: ProductGalleryLabels;
  priority?: boolean;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [direction, setDirection] = useState(0);
  const stageRef = useRef<HTMLUListElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const count = images.length;
  const poster = firstImagePoster(images);

  const L = {
    photo: labels.photo ?? "صورة",
    video: labels.video ?? "فيديو",
    audio: labels.audio ?? "صوت",
    playVideo: labels.playVideo ?? "تشغيل الفيديو",
    pauseVideo: labels.pauseVideo ?? "إيقاف الفيديو",
    listen: labels.listen ?? "استمع",
  };

  const select = useCallback(
    (next: number, options?: { scroll?: boolean; from?: number }) => {
      if (count === 0) return;
      const clamped = Math.min(count - 1, Math.max(0, next));
      const from = options?.from ?? index;
      setDirection(clamped > from ? 1 : clamped < from ? -1 : 0);
      setIndex(clamped);
      if (options?.scroll === false) return;
      const slide = stageRef.current?.children[clamped] as
        | HTMLElement
        | undefined;
      slide?.scrollIntoView({
        behavior: reduce ? "auto" : "smooth",
        block: "nearest",
        inline: "center",
      });
    },
    [count, index, reduce]
  );

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || count < 2) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const i = Array.prototype.indexOf.call(stage.children, entry.target);
          if (i >= 0) setIndex(i);
        }
      },
      { root: stage, threshold: 0.6 }
    );
    Array.from(stage.children).forEach((child) => observer.observe(child));
    return () => observer.disconnect();
  }, [count]);

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    if (lightboxOpen && !el.open) el.showModal();
    if (!lightboxOpen && el.open) el.close();
  }, [lightboxOpen]);

  const step = useCallback(
    (dir: 1 | -1) => select(index + dir, { from: index }),
    [index, select]
  );

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (count < 2) return;
    const forward = isRtl() ? "ArrowLeft" : "ArrowRight";
    const backward = isRtl() ? "ArrowRight" : "ArrowLeft";
    if (event.key === forward) {
      event.preventDefault();
      step(1);
    } else if (event.key === backward) {
      event.preventDefault();
      step(-1);
    } else if (event.key === "Home") {
      event.preventDefault();
      select(0, { from: index });
    } else if (event.key === "End") {
      event.preventDefault();
      select(count - 1, { from: index });
    }
  };

  if (count === 0) {
    return <MaterialPlate caption={plateCaption} className={className} />;
  }

  const current = images[index] ?? images[0];
  const kind = mediaKind(current);
  const kindLabel =
    kind === "video" ? L.video : kind === "audio" ? L.audio : L.photo;

  const slideVariants = {
    enter: (dir: number) =>
      reduce
        ? { opacity: 0 }
        : { opacity: 0, x: dir >= 0 ? 36 : -36, scale: 1.02 },
    center: { opacity: 1, x: 0, scale: 1 },
    exit: (dir: number) =>
      reduce
        ? { opacity: 0 }
        : { opacity: 0, x: dir >= 0 ? -28 : 28, scale: 0.985 },
  };

  const thumb = (
    img: MediaItem,
    i: number,
    sizeClass: string,
    ringId?: string
  ) => {
    const active = i === index;
    const k = mediaKind(img);
    return (
      <button
        type="button"
        aria-label={fill(labels.showImage, { n: i + 1 })}
        aria-current={active ? "true" : undefined}
        onClick={() => select(i, { from: index })}
        className={cn(
          "group/thumb relative block overflow-hidden rounded-[var(--ro-r-sm)] bg-[var(--ro-ink-900)] outline-offset-2 transition-[opacity,transform] duration-[var(--ro-dur-fast)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--ro-focus)] active:scale-[0.97]",
          sizeClass,
          active ? "opacity-100" : "opacity-55 hover:opacity-90"
        )}
      >
        {active && ringId ? (
          <m.span
            layoutId={ringId}
            className="pointer-events-none absolute inset-0 z-10 rounded-[inherit] ring-2 ring-[var(--ro-plum-500)] ring-offset-2 ring-offset-[var(--ro-canvas)]"
            transition={{ type: "spring", stiffness: 420, damping: 34 }}
          />
        ) : active ? (
          <span className="pointer-events-none absolute inset-0 z-10 rounded-[inherit] ring-2 ring-[var(--ro-plum-500)] ring-offset-2 ring-offset-[var(--ro-canvas)]" />
        ) : null}
        {k === "video" ? (
          <>
            <video
              src={img.path}
              muted
              playsInline
              preload="metadata"
              className="absolute inset-0 size-full object-cover"
              aria-hidden
            />
            <span className="absolute inset-0 flex items-center justify-center bg-[color-mix(in_srgb,var(--ro-ink-950)_35%,transparent)]">
              <Play
                className="size-4 fill-current text-ro-canvas"
                strokeWidth={1.5}
                aria-hidden
              />
            </span>
          </>
        ) : k === "audio" ? (
          <AudioThumbTile className="absolute inset-0" />
        ) : (
          <RoImage
            src={img.path}
            alt=""
            fill
            sizes="80px"
            priority
            className="object-cover transition-transform duration-500 ease-out group-hover/thumb:scale-[1.04]"
          />
        )}
        <span className="absolute bottom-1 end-1 inline-flex size-5 items-center justify-center rounded-[var(--ro-r-full)] bg-ro-ink/70 text-ro-canvas">
          {k === "video" ? (
            <Play className="size-2.5 fill-current" aria-hidden />
          ) : k === "audio" ? (
            <Volume2 className="size-2.5" strokeWidth={1.5} aria-hidden />
          ) : (
            <ImageIcon className="size-2.5" strokeWidth={1.5} aria-hidden />
          )}
        </span>
      </button>
    );
  };

  const stageBody = (img: MediaItem, i: number, mode: "mobile" | "desktop") => {
    const k = mediaKind(img);
    if (k === "video") {
      return (
        <ProductVideoStage
          src={img.path}
          poster={poster}
          title={img.alt}
          playLabel={L.playVideo}
          pauseLabel={L.pauseVideo}
          className={mode === "mobile" ? "absolute inset-0 aspect-auto" : undefined}
        />
      );
    }
    if (k === "audio") {
      return (
        <AudioPlayerStage
          src={img.path}
          title={img.alt}
          className={
            mode === "mobile"
              ? "absolute inset-0 aspect-auto rounded-none"
              : "rounded-none"
          }
        />
      );
    }
    if (mode === "mobile") {
      return (
        <button
          type="button"
          aria-label={`${labels.enlarge}: ${img.alt}`}
          className="absolute inset-0 cursor-zoom-in focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--ro-focus)]"
          onClick={() => {
            select(i, { scroll: false, from: index });
            setLightboxOpen(true);
          }}
        >
          <RoImage
            src={img.path}
            alt={img.alt}
            fill
            sizes="100vw"
            className="object-cover"
            priority={priority && i === 0}
          />
        </button>
      );
    }
    return (
      <ProductZoomStage
        src={img.path}
        alt={img.alt}
        priority={priority}
        enlargeLabel={`${labels.enlarge}: ${img.alt}`}
        onEnlarge={() => setLightboxOpen(true)}
        className="!block"
      />
    );
  };

  return (
    <LayoutGroup>
      <div
        className={cn("space-y-4", className)}
        role="group"
        aria-label={labels.gallery}
        onKeyDown={onKeyDown}
      >
        <div className="lg:grid lg:grid-cols-[5rem_minmax(0,1fr)] lg:gap-4">
          {count > 1 ? (
            <ul className="hidden max-h-[min(78vh,44rem)] flex-col gap-2.5 overflow-y-auto pe-1 lg:flex [scrollbar-width:thin]">
              {images.map((img, i) => (
                <li key={`v-${img.path}-${i}`} className="shrink-0">
                  {thumb(img, i, "size-20", "gallery-thumb-ring-desktop")}
                </li>
              ))}
            </ul>
          ) : (
            <span className="hidden lg:block" />
          )}

          <div className="relative min-w-0 overflow-hidden rounded-[1.1rem] border border-ro-line/40 bg-[var(--ro-ink-950)] shadow-[var(--ro-e2)]">
            {/* Mobile swipe rail */}
            <ul
              ref={stageRef}
              className="flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] lg:hidden [&::-webkit-scrollbar]:hidden"
            >
              {images.map((img, i) => (
                <li
                  key={`${img.path}-${i}`}
                  className="relative aspect-[4/5] w-full shrink-0 snap-center"
                >
                  {stageBody(img, i, "mobile")}
                </li>
              ))}
            </ul>

            {/* Desktop cinematic stage with crossfade */}
            <div className="relative hidden aspect-[4/5] lg:block">
              <AnimatePresence initial={false} custom={direction} mode="popLayout">
                <m.div
                  key={`${current.path}-${index}`}
                  custom={direction}
                  variants={slideVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={{
                    duration: reduce ? 0.14 : 0.42,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="absolute inset-0"
                >
                  {stageBody(current, index, "desktop")}
                </m.div>
              </AnimatePresence>
            </div>

            {/* Stage chrome */}
            <div className="pointer-events-none absolute inset-0 z-20">
              <span className="absolute start-3 top-14 inline-flex items-center gap-1.5 rounded-[var(--ro-r-full)] bg-ro-canvas/90 px-2.5 py-1 text-[0.68rem] font-semibold tracking-wide text-ro-ink shadow-sm md:top-3">
                {kind === "video" ? (
                  <Play className="size-3 fill-current" aria-hidden />
                ) : kind === "audio" ? (
                  <Volume2 className="size-3" strokeWidth={1.5} aria-hidden />
                ) : (
                  <ImageIcon className="size-3" strokeWidth={1.5} aria-hidden />
                )}
                {kindLabel}
              </span>

              {kind !== "audio" ? (
                <button
                  type="button"
                  aria-label={labels.enlarge}
                  onClick={() => setLightboxOpen(true)}
                  className="pointer-events-auto absolute end-3 top-3 inline-flex size-10 items-center justify-center rounded-[var(--ro-r-full)] bg-ro-canvas/90 text-ro-ink shadow-sm transition-transform duration-[var(--ro-dur-fast)] hover:scale-[1.04] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ro-focus)] active:scale-[0.96]"
                >
                  <Expand className="size-4" aria-hidden />
                </button>
              ) : null}

              {count > 1 ? (
                <>
                  <button
                    type="button"
                    aria-label={labels.prev}
                    disabled={index === 0}
                    onClick={() => step(-1)}
                    className="pointer-events-auto absolute start-3 top-1/2 hidden size-11 -translate-y-1/2 items-center justify-center rounded-[var(--ro-r-full)] bg-ro-canvas/88 text-ro-ink shadow-sm transition-opacity disabled:opacity-30 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ro-focus)] lg:inline-flex"
                  >
                    <ChevronLeft className="size-5 rtl:rotate-180" aria-hidden />
                  </button>
                  <button
                    type="button"
                    aria-label={labels.next}
                    disabled={index === count - 1}
                    onClick={() => step(1)}
                    className="pointer-events-auto absolute end-3 top-1/2 hidden size-11 -translate-y-1/2 items-center justify-center rounded-[var(--ro-r-full)] bg-ro-canvas/88 text-ro-ink shadow-sm transition-opacity disabled:opacity-30 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ro-focus)] lg:inline-flex"
                  >
                    <ChevronRight className="size-5 rtl:rotate-180" aria-hidden />
                  </button>
                  <p
                    aria-hidden
                    className="absolute bottom-3 start-3 rounded-[var(--ro-r-full)] bg-ro-ink/65 px-2.5 py-1 text-xs text-ro-canvas tabular-nums backdrop-blur-sm"
                  >
                    <bdi dir="ltr">
                      {index + 1} / {count}
                    </bdi>
                  </p>
                </>
              ) : null}
            </div>
          </div>
        </div>

        {count > 1 ? (
          <ul className="flex gap-2.5 overflow-x-auto pb-1 lg:hidden">
            {images.map((img, i) => (
              <li key={`h-${img.path}-${i}`} className="shrink-0">
                {thumb(img, i, "size-[4.5rem]", "gallery-thumb-ring-mobile")}
              </li>
            ))}
          </ul>
        ) : null}

        {/* Cinematic lightbox */}
        <dialog
          ref={dialogRef}
          aria-labelledby={titleId}
          className="m-0 h-[100dvh] w-[100vw] max-h-none max-w-none overflow-hidden border-0 bg-[color-mix(in_srgb,var(--ro-ink-950)_96%,black)] p-0 text-ro-canvas backdrop:bg-black/85 open:flex open:flex-col"
          onClose={() => setLightboxOpen(false)}
          onClick={(e) => {
            if (e.target === dialogRef.current) setLightboxOpen(false);
          }}
          onKeyDown={onKeyDown}
        >
          {lightboxOpen ? (
            <>
              <div className="relative min-h-0 flex-1">
                <h2 id={titleId} className="sr-only">
                  {current.alt}
                </h2>
                <AnimatePresence initial={false} custom={direction} mode="wait">
                  <m.div
                    key={`lb-${current.path}-${index}`}
                    custom={direction}
                    variants={slideVariants}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={{
                      duration: reduce ? 0.12 : 0.36,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className="absolute inset-0 flex items-center justify-center p-4 md:p-8"
                  >
                    {kind === "video" ? (
                      <video
                        src={current.path}
                        className="max-h-full max-w-full object-contain"
                        controls
                        playsInline
                        autoPlay
                        aria-label={current.alt}
                      />
                    ) : kind === "audio" ? (
                      <AudioPlayerStage
                        src={current.path}
                        title={current.alt}
                        className="aspect-square w-full max-w-md rounded-[1.1rem]"
                      />
                    ) : (
                      <div className="relative h-full w-full">
                        <RoImage
                          src={current.path}
                          alt={current.alt}
                          fill
                          sizes="100vw"
                          className="object-contain"
                          priority
                        />
                      </div>
                    )}
                  </m.div>
                </AnimatePresence>

                <button
                  type="button"
                  aria-label={labels.close}
                  onClick={() => setLightboxOpen(false)}
                  className="absolute end-4 top-4 z-30 inline-flex size-11 items-center justify-center rounded-[var(--ro-r-full)] bg-ro-canvas/92 text-ro-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ro-focus)]"
                >
                  <X className="size-5" aria-hidden />
                </button>

                {count > 1 ? (
                  <>
                    <button
                      type="button"
                      aria-label={labels.prev}
                      disabled={index === 0}
                      onClick={() => step(-1)}
                      className="absolute start-4 top-1/2 z-30 inline-flex size-12 -translate-y-1/2 items-center justify-center rounded-[var(--ro-r-full)] bg-ro-canvas/90 text-ro-ink disabled:opacity-35 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ro-focus)]"
                    >
                      <ChevronLeft className="size-5 rtl:rotate-180" aria-hidden />
                    </button>
                    <button
                      type="button"
                      aria-label={labels.next}
                      disabled={index === count - 1}
                      onClick={() => step(1)}
                      className="absolute end-4 top-1/2 z-30 inline-flex size-12 -translate-y-1/2 items-center justify-center rounded-[var(--ro-r-full)] bg-ro-canvas/90 text-ro-ink disabled:opacity-35 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ro-focus)]"
                    >
                      <ChevronRight className="size-5 rtl:rotate-180" aria-hidden />
                    </button>
                  </>
                ) : null}
              </div>

              {count > 1 ? (
                <div className="shrink-0 border-t border-ro-canvas/10 bg-ro-ink/40 px-4 py-3 backdrop-blur-md">
                  <div className="mx-auto flex max-w-4xl items-center gap-3">
                    <p
                      role="status"
                      className="shrink-0 text-xs tabular-nums text-ro-canvas/70"
                    >
                      {fill(labels.counter, {
                        current: index + 1,
                        total: count,
                      })}
                    </p>
                    <ul className="flex min-w-0 flex-1 gap-2 overflow-x-auto [scrollbar-width:none]">
                      {images.map((img, i) => (
                        <li key={`lb-t-${img.path}-${i}`} className="shrink-0">
                          {thumb(img, i, "size-14")}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              ) : null}
            </>
          ) : null}
        </dialog>
      </div>
    </LayoutGroup>
  );
}
