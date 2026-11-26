"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Download, ImagePlus, LoaderCircle, Music2, RefreshCw, Stamp, Trash2, Video, WandSparkles } from "lucide-react";
import { toast } from "sonner";
import {
  attachProductImageAction,
  removeProductImageAction,
  setProductStudioAction,
  setProductWatermarkAction,
  updateProductImageAltsAction,
} from "@/app/actions";
import { StudioAudioPlayer, StudioVideoPlayer } from "@/components/admin/media-players";
import { SuggestEnAltPair, type SuggestEnLabels } from "@/components/admin/suggest-en";
import { ConfirmDialog, Dialog } from "@/components/ui/dialog";
import { compressImageForUpload } from "@/lib/catalog/client-compress";
import { PRODUCT_MEDIA_SLOTS } from "@/lib/catalog/media-slots";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { isStaleBuild, reloadOnce } from "@/lib/ui/build-watch";
import { cn } from "@/lib/utils";

type Row = { id: string; path: string; altAr: string; altEn: string; sortOrder: number; kind?: string; slot?: string };
type Slot = (typeof PRODUCT_MEDIA_SLOTS)[number];

const LIMIT = { image: 10, video: 48, audio: 16 } as const;
const ACCEPT = {
  image: "image/jpeg,image/png,image/webp",
  video: "video/mp4,video/webm",
  audio: "audio/mpeg,audio/ogg",
} as const;

/** Every row in its slot; older rows without a slot fill the empty ones in order. */
function place(rows: Row[]): Map<string, Row> {
  const by = new Map<string, Row>();
  const loose: Row[] = [];
  for (const r of rows) {
    if (r.slot && PRODUCT_MEDIA_SLOTS.some((s) => s.id === r.slot)) by.set(r.slot, r);
    else loose.push(r);
  }
  for (const r of loose) {
    const free = PRODUCT_MEDIA_SLOTS.find((s) => s.kind === (r.kind ?? "image") && !by.has(s.id));
    if (free) by.set(free.id, r);
  }
  return by;
}

export function MediaBoard({
  productId,
  images,
  dict,
  translate,
  locale,
}: {
  productId: string;
  images: Row[];
  dict: Dictionary["admin"];
  translate: SuggestEnLabels;
  locale: string;
}) {
  const ar = locale === "ar";
  const L = (a: string, e: string) => (ar ? a : e);
  const router = useRouter();
  const [busy, setBusy] = useState<Record<string, string>>({});
  const [seal, setSeal] = useState(true);
  const [drop, setDrop] = useState<string | null>(null);
  const [remove, setRemove] = useState<Row | null>(null);
  const [edit, setEdit] = useState<Row | null>(null);
  const [pending, start] = useTransition();
  const input = useRef<HTMLInputElement>(null);
  const target = useRef<Slot | null>(null);
  const by = place(images);
  const filled = by.size;
  const unmarked = images.filter((i) => (i.kind ?? "image") === "image" && i.path.startsWith("/uploads/") && !i.path.endsWith("-wm.webp")).length;

  useEffect(() => {
    const stop = (e: DragEvent) => e.preventDefault();
    window.addEventListener("dragover", stop);
    window.addEventListener("drop", stop);
    return () => {
      window.removeEventListener("dragover", stop);
      window.removeEventListener("drop", stop);
    };
  }, []);

  const why = (code?: string) =>
    code === "NOTHING_FOUND"
      ? L("لم يُعثر على القطعة في الصورة. جرّب صورة تظهر فيها كاملة.", "No piece found in the picture. Try one that shows it whole.")
      : code === "ENGINE"
        ? L("محرك التفريغ غير جاهز على الخادم.", "The cut-out engine is not ready on the server.")
        : code === "TYPE"
      ? dict.imagesErrorType
      : code === "SIZE"
        ? dict.imagesErrorSize
        : code === "DIM"
          ? dict.imagesErrorDim
          : code === "MAX"
            ? dict.imagesErrorMax
            : dict.imagesErrorGeneric;

  /** Network or version trouble is told apart from a refusal, and never blanks the page. */
  async function guard<T extends { ok: boolean; error?: string }>(fn: () => Promise<T>, done: string): Promise<boolean> {
    try {
      const res = await fn();
      if (!res.ok) {
        toast.error(why(res.error));
        return false;
      }
      toast.success(done);
      router.refresh();
      return true;
    } catch {
      if (await isStaleBuild()) {
        toast.message(L("نُشرت نسخة أحدث، نحدّث الصفحة…", "A newer version is live; reloading…"));
        if (reloadOnce()) return false;
      }
      toast.error(L("تعذّر الاتصال، لم يتغيّر شيء. أعد المحاولة.", "No connection; nothing changed. Try again."));
      return false;
    }
  }

  async function upload(slot: Slot, raw: File) {
    if (raw.size > LIMIT[slot.kind] * 1024 * 1024) {
      toast.error(L(`الحد الأقصى ${LIMIT[slot.kind]} ميغابايت`, `Up to ${LIMIT[slot.kind]} MB`));
      return;
    }
    setBusy((b) => ({ ...b, [slot.id]: slot.kind === "image" ? URL.createObjectURL(raw) : "1" }));
    const file = slot.kind === "image" ? await compressImageForUpload(raw) : raw;
    const prev = by.get(slot.id);
    const fd = new FormData();
    fd.set("productId", productId);
    fd.set("slot", slot.id);
    fd.set("file", file);
    if (prev) {
      fd.set("replaceId", prev.id);
      fd.set("altAr", prev.altAr);
      fd.set("altEn", prev.altEn);
    }
    fd.set("watermark", seal ? "1" : "0");
    await guard(() => attachProductImageAction(null, fd), L("حُفظ الملف", "Saved"));
    setBusy((b) => {
      const { [slot.id]: was, ...rest } = b;
      if (was?.startsWith("blob:")) URL.revokeObjectURL(was);
      return rest;
    });
  }

  /** Several files at once: each goes to the next empty place of its kind. */
  async function many(files: File[], first: Slot) {
    const kindOf = (f: File) => (f.type.startsWith("video") ? "video" : f.type.startsWith("audio") ? "audio" : "image");
    const taken = new Set(by.keys());
    let use: Slot | null = first;
    for (const f of files.slice(0, PRODUCT_MEDIA_SLOTS.length)) {
      const k = kindOf(f);
      const slot: Slot | undefined = use && use.kind === k ? use : PRODUCT_MEDIA_SLOTS.find((s) => s.kind === k && !taken.has(s.id));
      use = null;
      if (!slot) {
        toast.error(L("لا مكان فارغ لهذا النوع", "No empty place for that kind"));
        continue;
      }
      taken.add(slot.id);
      await upload(slot, f);
    }
  }

  const tile = (slot: Slot) => {
    const media = by.get(slot.id) ?? null;
    const working = busy[slot.id];
    const label = ar ? slot.labelAr : slot.labelEn;
    const shown = working?.startsWith("blob:") ? working : media?.path;
    const marked = media?.path.endsWith("-wm.webp");
    const studio = media ? /-st(-wm)?\.webp$/.test(media.path) : false;
    const cutting = busy[slot.id] === "cut";
    // pictures that came with the site (not uploaded here) cannot be re-worked
    const own = Boolean(media?.path.startsWith("/uploads/"));
    const notOwn = L("هذه صورة من صور الموقع الأصلية: استبدلها برفع صورة لتفعيل هذا الزر", "A built-in picture: replace it with an upload to use this");
    const Icon = slot.kind === "video" ? Video : slot.kind === "audio" ? Music2 : ImagePlus;
    const pick = () => {
      target.current = slot;
      if (input.current) {
        input.current.accept = ACCEPT[slot.kind];
        input.current.value = "";
        input.current.click();
      }
    };
    return (
      <article
        key={slot.id}
        className={cn("rad-mdb-tile", slot.id === "hero" && "is-hero", slot.kind !== "image" && "is-av", drop === slot.id && "is-drop", !media && "is-empty")}
        onDragOver={(e) => {
          e.preventDefault();
          setDrop(slot.id);
        }}
        onDragLeave={() => setDrop((d) => (d === slot.id ? null : d))}
        onDrop={(e) => {
          e.preventDefault();
          setDrop(null);
          const files = [...e.dataTransfer.files];
          if (files.length) void many(files, slot);
        }}
      >
        {shown && slot.kind === "image" ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={shown} alt={media?.altAr || label} />
        ) : media && slot.kind === "video" ? (
          <StudioVideoPlayer src={media.path} />
        ) : media && slot.kind === "audio" ? (
          <StudioAudioPlayer src={media.path} label={label} />
        ) : (
          <button type="button" className="rad-mdb-empty" onClick={pick}>
            <Icon className="size-7" strokeWidth={1.25} aria-hidden />
            <b>{label}</b>
            <span>{ar ? slot.hintAr : slot.hintEn}</span>
            <em>
              {L("اسحب ملفاً أو اضغط للاختيار", "Drop a file or click")} · <bdi dir="ltr">{LIMIT[slot.kind]}MB</bdi>
            </em>
          </button>
        )}
        {working ? (
          <span className="rad-mdb-busy" role="status">
            <LoaderCircle className="size-6 animate-spin" aria-hidden />{" "}
            {cutting ? L("يفرّغ القطعة…", "Cutting out…") : dict.imagesUploading}
          </span>
        ) : null}
        {media ? (
          <footer>
            <b>{label}</b>
            <span>
              {slot.kind === "image" ? (
                <>
                  <button
                    type="button"
                    aria-pressed={marked}
                    title={!own ? notOwn : marked ? L("إزالة العلامة المائية", "Remove watermark") : L("إضافة العلامة المائية", "Add watermark")}
                    aria-label={`${marked ? L("إزالة العلامة المائية", "Remove watermark") : L("إضافة العلامة المائية", "Add watermark")}: ${label}`}
                    disabled={pending || !media.path.startsWith("/uploads/")}
                    onClick={() => {
                      const fd = new FormData();
                      fd.set("productId", productId);
                      fd.set("imageId", media.id);
                      fd.set("on", marked ? "0" : "1");
                      start(async () => {
                        await guard(() => setProductWatermarkAction(fd), marked ? L("أُزيلت العلامة", "Removed") : L("أُضيفت العلامة", "Added"));
                      });
                    }}
                  >
                    <Stamp className="size-4" strokeWidth={1.5} aria-hidden />
                  </button>
                  <button
                    type="button"
                    aria-pressed={studio}
                    title={!own ? notOwn : studio ? L("إرجاع الصورة كما صُوّرت", "Back to the photograph") : L("تفريغ على خلفية الاستوديو", "Cut out onto the studio")}
                    aria-label={`${studio ? L("إرجاع الصورة كما صُوّرت", "Back to the photograph") : L("تفريغ على خلفية الاستوديو", "Cut out onto the studio")}: ${label}`}
                    disabled={pending || Boolean(working) || !media.path.startsWith("/uploads/")}
                    onClick={async () => {
                      const fd = new FormData();
                      fd.set("productId", productId);
                      fd.set("imageId", media.id);
                      fd.set("on", studio ? "0" : "1");
                      setBusy((b) => ({ ...b, [slot.id]: "cut" }));
                      await guard(() => setProductStudioAction(fd), studio ? L("عادت الصورة كما صُوّرت", "Photograph restored") : L("فُرّغت على خلفية الاستوديو", "Cut out onto the studio"));
                      setBusy((b) => Object.fromEntries(Object.entries(b).filter(([k]) => k !== slot.id)));
                    }}
                  >
                    <WandSparkles className="size-4" strokeWidth={1.5} aria-hidden />
                  </button>
                  <button type="button" className="txt" onClick={() => setEdit(media)} aria-label={`${L("النص البديل", "Alt text")}: ${label}`}>
                    ALT
                  </button>
                </>
              ) : null}
              <a href={media.path} download target="_blank" rel="noopener noreferrer" title={L("تحميل", "Download")} aria-label={`${L("تحميل", "Download")}: ${label}`}>
                <Download className="size-4" strokeWidth={1.5} aria-hidden />
              </a>
              <button type="button" title={L("استبدال", "Replace")} aria-label={`${L("استبدال", "Replace")}: ${label}`} disabled={Boolean(working)} onClick={pick}>
                <RefreshCw className="size-4" strokeWidth={1.5} aria-hidden />
              </button>
              <button type="button" className="del" title={dict.imagesRemove} aria-label={`${dict.imagesRemove}: ${label}`} disabled={Boolean(working)} onClick={() => setRemove(media)}>
                <Trash2 className="size-4" strokeWidth={1.5} aria-hidden />
              </button>
            </span>
          </footer>
        ) : null}
      </article>
    );
  };

  return (
    <div className="rad-mdb">
      <div className="rad-mdb-bar">
        <p>
          <b className="tabular-nums">
            <bdi dir="ltr">{`${filled}/${PRODUCT_MEDIA_SLOTS.length}`}</bdi>
          </b>{" "}
          {L("وسائط مكتملة", "filled")}
        </p>
        <label>
          <input type="checkbox" checked={seal} onChange={(e) => setSeal(e.target.checked)} />
          {L("ختم الشعار على الصور الجديدة", "House seal on new pictures")}
        </label>
        {unmarked > 0 ? (
          <button
            type="button"
            className="rad-btn rad-gh rad-sm"
            disabled={pending}
            onClick={() => {
              const fd = new FormData();
              fd.set("productId", productId);
              fd.set("on", "1");
              start(async () => {
                await guard(() => setProductWatermarkAction(fd), L("خُتمت كل الصور", "All pictures sealed"));
              });
            }}
          >
            <Stamp className="size-4" strokeWidth={1.5} aria-hidden /> {L(`اختم الصور الحالية (${unmarked})`, `Seal current pictures (${unmarked})`)}
          </button>
        ) : null}
      </div>
      <div className="rad-mdb-grid">{PRODUCT_MEDIA_SLOTS.map(tile)}</div>
      <input
        ref={input}
        type="file"
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f && target.current) void upload(target.current, f);
        }}
      />
      <ConfirmDialog
        open={remove !== null}
        onClose={() => setRemove(null)}
        onConfirm={() => {
          const row = remove;
          setRemove(null);
          if (!row) return;
          const fd = new FormData();
          fd.set("imageId", row.id);
          fd.set("productId", productId);
          start(async () => {
            await guard(() => removeProductImageAction(fd), L("حُذف الملف", "Deleted"));
          });
        }}
        title={L("حذف هذا الملف؟", "Delete this file?")}
        body={L("يُحذف من صفحة المنتج نهائياً ولا يمكن استرجاعه.", "It leaves the product page for good.")}
        confirmLabel={dict.imagesRemove}
        cancelLabel={L("رجوع", "Back")}
        pending={pending}
        destructive
      />
      <Dialog open={edit !== null} onClose={() => setEdit(null)} title={L("وصف الصورة لمن لا يراها", "Picture description")} size="md">
        {edit ? (
          <form
            className="space-y-4"
            action={(fd) => {
              start(async () => {
                const done = await guard(
                  async () => {
                    await updateProductImageAltsAction(fd);
                    return { ok: true };
                  },
                  L("حُفظ الوصف", "Saved")
                );
                if (done) setEdit(null);
              });
            }}
          >
            <input type="hidden" name="imageId" value={edit.id} />
            <input type="hidden" name="productId" value={productId} />
            <SuggestEnAltPair arLabel={dict.imagesAltAr} enLabel={dict.imagesAltEn} arDefault={edit.altAr} enDefault={edit.altEn} labels={translate} />
            <button type="submit" className="rad-btn rad-pri rad-sm" disabled={pending}>
              {L("حفظ", "Save")}
            </button>
          </form>
        ) : null}
      </Dialog>
    </div>
  );
}
