"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  attachProductImageAction,
  removeProductImageAction,
  updateProductImageAltsAction,
  type ActionResult,
} from "@/app/actions";
import {
  StudioAudioPlayer,
  StudioVideoPlayer,
} from "@/components/admin/media-players";
import {
  SuggestEnAltPair,
  type SuggestEnLabels,
} from "@/components/admin/suggest-en";
import { useMotion } from "@/components/motion";
import { PRODUCT_MEDIA_SLOTS } from "@/lib/catalog/media-slots";
import { compressImageForUpload } from "@/lib/catalog/client-compress";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { cn } from "@/lib/utils";
import {
  Download,
  ImagePlus,
  Music2,
  Pencil,
  Trash2,
  Video,
} from "lucide-react";
import { m } from "motion/react";

type MediaRow = {
  id: string;
  path: string;
  altAr: string;
  altEn: string;
  sortOrder: number;
  kind?: string;
  slot?: string;
};

const initial: ActionResult | null = null;

function errorLabel(dict: Dictionary["admin"], code: string | undefined) {
  switch (code) {
    case "TYPE":
      return dict.imagesErrorType;
    case "SIZE":
      return dict.imagesErrorSize;
    case "DIM":
      return dict.imagesErrorDim;
    case "MAX":
      return dict.imagesErrorMax;
    default:
      return dict.imagesErrorGeneric;
  }
}

function acceptFor(kind: "image" | "video" | "audio") {
  if (kind === "video") return "video/mp4,video/webm";
  if (kind === "audio") return "audio/mpeg,audio/ogg";
  return "image/jpeg,image/png,image/webp";
}

function SlotIcon({ kind }: { kind: "image" | "video" | "audio" }) {
  if (kind === "video") return <Video className="size-5" strokeWidth={1.5} aria-hidden />;
  if (kind === "audio") return <Music2 className="size-5" strokeWidth={1.5} aria-hidden />;
  return <ImagePlus className="size-5" strokeWidth={1.5} aria-hidden />;
}

function SlotCard({
  productId,
  slot,
  media,
  dict,
  translate,
  locale,
}: {
  productId: string;
  slot: (typeof PRODUCT_MEDIA_SLOTS)[number];
  media: MediaRow | null;
  dict: Dictionary["admin"];
  translate: SuggestEnLabels;
  locale: string;
}) {
  const ar = locale === "ar";
  const { lite } = useMotion();
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [state, action, pending] = useActionState(attachProductImageAction, initial);
  const [preview, setPreview] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [uploading, startUpload] = useTransition();

  useEffect(() => {
    if (state?.ok) {
      setPreview(null);
      setLocalError(null);
      router.refresh();
    }
  }, [state, router]);

  useEffect(() => {
    return () => {
      if (preview?.startsWith("blob:")) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  const label = ar ? slot.labelAr : slot.labelEn;
  const hint = ar ? slot.hintAr : slot.hintEn;
  const busy = pending || uploading;

  async function handleFiles(files: FileList | null) {
    const raw = files?.[0];
    if (!raw || !inputRef.current) return;
    setLocalError(null);
    const file =
      slot.kind === "image" ? await compressImageForUpload(raw) : raw;
    if (preview?.startsWith("blob:")) URL.revokeObjectURL(preview);
    if (slot.kind === "image" || slot.kind === "video") {
      setPreview(URL.createObjectURL(file));
    } else {
      setPreview(null);
    }
    const dt = new DataTransfer();
    dt.items.add(file);
    inputRef.current.files = dt.files;
    // Auto-submit after pick — one gesture, like Shopify/Linear media slots.
    const form = inputRef.current.closest("form");
    if (form) {
      startUpload(() => {
        form.requestSubmit();
      });
    }
  }

  const shownPath = preview || media?.path || null;
  const isImage = slot.kind === "image";
  const isVideo = slot.kind === "video";
  const isAudio = slot.kind === "audio";

  return (
    <m.article
      layout={!lite}
      initial={lite ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="overflow-hidden rounded-[18px] border"
      style={{
        borderColor: media
          ? "color-mix(in srgb, var(--rad-ac) 40%, var(--rad-bd))"
          : "var(--rad-bd)",
        background: "var(--rad-surface2)",
      }}
    >
      <header className="flex items-start justify-between gap-3 border-b px-4 py-3" style={{ borderColor: "var(--rad-bd)" }}>
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-sm font-semibold text-[color:var(--rad-tx)]">
            <span className="text-[color:var(--rad-ac)]">
              <SlotIcon kind={slot.kind} />
            </span>
            {label}
            {slot.id === "hero" && media ? (
              <span
                className="rounded-full px-2 py-0.5 text-[10px] font-bold text-white"
                style={{ background: "var(--rad-acf)" }}
              >
                {dict.imagesPrimary}
              </span>
            ) : null}
          </p>
          <p className="mt-0.5 text-xs text-[color:var(--rad-tx3)]">{hint}</p>
        </div>
        {media ? (
          <div className="flex shrink-0 flex-wrap gap-1.5">
            <a
              href={media.path}
              download={media.path.split("/").pop() || "media"}
              target="_blank"
              rel="noopener noreferrer"
              className="rad-btn rad-gh rad-sm inline-flex items-center gap-1"
            >
              <Download className="size-3.5" strokeWidth={1.5} aria-hidden />
              {ar ? "تحميل" : "Download"}
            </a>
            <form action={removeProductImageAction}>
              <input type="hidden" name="imageId" value={media.id} />
              <input type="hidden" name="productId" value={productId} />
              <button type="submit" className="rad-btn rad-dng rad-sm inline-flex items-center gap-1">
                <Trash2 className="size-3.5" strokeWidth={1.5} aria-hidden />
                {dict.imagesRemove}
              </button>
            </form>
          </div>
        ) : null}
      </header>

      <div className="space-y-3 p-4">
        {isImage ? (
          <div className="relative aspect-[4/3] overflow-hidden rounded-[14px] bg-[color:var(--rad-surface3)]">
            {shownPath ? (
              // eslint-disable-next-line @next/next/no-img-element -- uploads are volume-mounted; next/image optimizer often 404s them
              <img
                src={shownPath}
                alt={media?.altAr || media?.altEn || label}
                className="size-full object-cover"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).style.opacity = "0.25";
                }}
              />
            ) : (
              <div className="flex size-full flex-col items-center justify-center gap-2 text-[color:var(--rad-tx3)]">
                <ImagePlus className="size-8 opacity-50" strokeWidth={1.5} aria-hidden />
                <span className="text-xs">{ar ? "لا صورة بعد" : "No image yet"}</span>
              </div>
            )}
            {busy ? (
              <div className="absolute inset-0 flex items-center justify-center bg-black/35 text-sm font-semibold text-white">
                {dict.imagesUploading}
              </div>
            ) : null}
          </div>
        ) : null}

        {isVideo ? (
          shownPath ? (
            <StudioVideoPlayer src={shownPath} />
          ) : (
            <div className="flex aspect-video flex-col items-center justify-center gap-2 rounded-[14px] bg-[color:var(--rad-surface3)] text-[color:var(--rad-tx3)]">
              <Video className="size-8 opacity-50" strokeWidth={1.5} aria-hidden />
              <span className="text-xs">{ar ? "لا فيديو بعد" : "No video yet"}</span>
            </div>
          )
        ) : null}

        {isAudio ? (
          media ? (
            <StudioAudioPlayer src={media.path} label={label} />
          ) : (
            <div className="flex h-24 flex-col items-center justify-center gap-2 rounded-[14px] bg-[color:var(--rad-surface3)] text-[color:var(--rad-tx3)]">
              <Music2 className="size-7 opacity-50" strokeWidth={1.5} aria-hidden />
              <span className="text-xs">{ar ? "لا عينة صوت بعد" : "No audio yet"}</span>
            </div>
          )
        ) : null}

        <form action={action} className="space-y-3">
          <input type="hidden" name="productId" value={productId} />
          <input type="hidden" name="slot" value={slot.id} />
          {media ? (
            <>
              <input type="hidden" name="altAr" value={media.altAr} />
              <input type="hidden" name="altEn" value={media.altEn} />
            </>
          ) : (
            <SuggestEnAltPair
              arLabel={dict.imagesAltAr}
              enLabel={dict.imagesAltEn}
              labels={translate}
            />
          )}
          <div
            role="button"
            tabIndex={0}
            className={cn(
              "flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-[14px] border border-dashed px-3 py-5 text-center transition-[border-color,background-color,transform]",
              dragging && "scale-[0.99]"
            )}
            style={{
              borderColor: dragging ? "var(--rad-ac)" : "var(--rad-bd2)",
              background: dragging ? "var(--rad-acs)" : "transparent",
            }}
            onClick={() => inputRef.current?.click()}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                inputRef.current?.click();
              }
            }}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              void handleFiles(e.dataTransfer.files);
            }}
          >
            <SlotIcon kind={slot.kind} />
            <p className="text-sm font-medium text-[color:var(--rad-tx)]">
              {media
                ? ar
                  ? "استبدال الملف"
                  : "Replace file"
                : ar
                  ? "اسحب الملف هنا أو اختر من الجهاز"
                  : "Drop a file here or choose from device"}
            </p>
            <p className="text-[11px] text-[color:var(--rad-tx3)]">
              {slot.kind === "image"
                ? ar
                  ? "يُضغط تلقائياً (WebP) لتوفير موارد السيرفر"
                  : "Auto-compressed (WebP) to save server resources"
                : slot.kind === "video"
                  ? "MP4 / WebM · ≤ 48MB"
                  : "MP3 / OGG · ≤ 16MB"}
            </p>
            <input
              ref={inputRef}
              type="file"
              name="file"
              accept={acceptFor(slot.kind)}
              required={!media}
              className="sr-only"
              onChange={(e) => void handleFiles(e.target.files)}
            />
          </div>
          {(state && !state.ok) || localError ? (
            <p className="text-sm" style={{ color: "var(--rad-err)" }} role="alert">
              {localError ??
                errorLabel(dict, state && !state.ok ? state.error : undefined)}
            </p>
          ) : null}
        </form>

        {media && isImage ? (
          <form action={updateProductImageAltsAction} className="space-y-2 border-t pt-3" style={{ borderColor: "var(--rad-bd)" }}>
            <input type="hidden" name="imageId" value={media.id} />
            <input type="hidden" name="productId" value={productId} />
            <SuggestEnAltPair
              arLabel={dict.imagesAltAr}
              enLabel={dict.imagesAltEn}
              arDefault={media.altAr}
              enDefault={media.altEn}
              labels={translate}
            />
            <button type="submit" className="rad-btn rad-gh rad-sm inline-flex items-center gap-1.5">
              <Pencil width={14} height={14} strokeWidth={1.5} aria-hidden />
              {dict.edit}
            </button>
          </form>
        ) : null}
      </div>
    </m.article>
  );
}

/**
 * Product media studio — fixed named slots (5 photos + video + audio),
 * compression, polished players, and admin download.
 */
export function ImageUploader({
  productId,
  images,
  dict,
  translate,
  bare = false,
  locale = "ar",
}: {
  productId: string;
  images: MediaRow[];
  dict: Dictionary["admin"];
  translate: SuggestEnLabels;
  bare?: boolean;
  locale?: string;
}) {
  const ar = locale === "ar";
  const bySlot = new Map<string, MediaRow>();
  const orphans: MediaRow[] = [];
  for (const img of images) {
    if (img.slot && PRODUCT_MEDIA_SLOTS.some((s) => s.id === img.slot)) {
      bySlot.set(img.slot, img);
    } else {
      orphans.push(img);
    }
  }

  // Map legacy unslotted rows into empty slots by kind/order so old products still show.
  const emptyImageSlots = PRODUCT_MEDIA_SLOTS.filter(
    (s) => s.kind === "image" && !bySlot.has(s.id)
  );
  const leftoverImages = orphans.filter((o) => (o.kind ?? "image") === "image");
  leftoverImages.forEach((img, i) => {
    const target = emptyImageSlots[i];
    if (target) bySlot.set(target.id, { ...img, slot: target.id });
  });
  if (!bySlot.has("video")) {
    const v = orphans.find((o) => o.kind === "video");
    if (v) bySlot.set("video", { ...v, slot: "video" });
  }
  if (!bySlot.has("audio")) {
    const a = orphans.find((o) => o.kind === "audio");
    if (a) bySlot.set("audio", { ...a, slot: "audio" });
  }

  const imageSlots = PRODUCT_MEDIA_SLOTS.filter((s) => s.kind === "image");
  const avSlots = PRODUCT_MEDIA_SLOTS.filter((s) => s.kind !== "image");
  const filled = PRODUCT_MEDIA_SLOTS.filter((s) => bySlot.has(s.id)).length;

  const body = (
    <div className="space-y-6">
      {!bare ? (
        <div>
          <h2 className="font-display text-lg font-semibold" style={{ color: "var(--rad-tx)" }}>
            {dict.imagesTitle}
          </h2>
          <p className="mt-1 text-xs" style={{ color: "var(--rad-tx3)" }}>
            {dict.imagesLimits}
          </p>
        </div>
      ) : (
        <p className="text-xs" style={{ color: "var(--rad-tx3)" }}>
          {dict.imagesLimits}
        </p>
      )}

      <div
        className="flex flex-wrap items-center justify-between gap-2 rounded-[14px] border px-3.5 py-2.5 text-sm"
        style={{
          borderColor: "color-mix(in srgb, var(--rad-ac) 30%, var(--rad-bd))",
          background: "color-mix(in srgb, var(--rad-ac) 8%, transparent)",
        }}
      >
        <p className="font-medium text-[color:var(--rad-tx)]">
          {ar ? "استوديو وسائط المنتج" : "Product media studio"}
        </p>
        <p className="tabular-nums text-[color:var(--rad-tx2)]" dir="ltr">
          <bdi dir="ltr">
            {filled}/{PRODUCT_MEDIA_SLOTS.length}
          </bdi>
          {ar ? " مكتمل" : " filled"}
        </p>
      </div>

      <section className="space-y-3">
        <h3 className="text-sm font-semibold text-[color:var(--rad-tx)]">
          {ar ? "قوالب الصور (5)" : "Image templates (5)"}
        </h3>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {imageSlots.map((slot) => (
            <SlotCard
              key={slot.id}
              productId={productId}
              slot={slot}
              media={bySlot.get(slot.id) ?? null}
              dict={dict}
              translate={translate}
              locale={locale}
            />
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <h3 className="text-sm font-semibold text-[color:var(--rad-tx)]">
          {ar ? "فيديو وصوت" : "Video & audio"}
        </h3>
        <div className="grid gap-4 lg:grid-cols-2">
          {avSlots.map((slot) => (
            <SlotCard
              key={slot.id}
              productId={productId}
              slot={slot}
              media={bySlot.get(slot.id) ?? null}
              dict={dict}
              translate={translate}
              locale={locale}
            />
          ))}
        </div>
      </section>
    </div>
  );

  if (bare) return body;

  return (
    <section
      className="space-y-4 rounded-[14px] border p-4 sm:p-5"
      style={{
        borderColor: "var(--rad-bd)",
        background: "var(--rad-surface)",
      }}
    >
      {body}
    </section>
  );
}
