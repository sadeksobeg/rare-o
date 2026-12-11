"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Crosshair, Download, ImagePlus, LoaderCircle, Music2, RefreshCw, Stamp, Trash2, Video } from "lucide-react";
import { toast } from "sonner";
import {
  attachProductImageAction,
  removeProductImageAction,
  setProductWatermarkAction,
  updateProductImageAltsAction,
  updateProductImageDepthEllipseAction,
  updateProductImageFocalAction,
} from "@/app/actions";
import { ImageDepthEllipseEditor } from "@/components/admin/image-depth-ellipse-editor";
import { ImageFocalEditor } from "@/components/admin/image-focal-editor";
import { StudioAudioPlayer, StudioVideoPlayer } from "@/components/admin/media-players";
import { SuggestEnAltPair, type SuggestEnLabels } from "@/components/admin/suggest-en";
import { ConfirmDialog, Dialog } from "@/components/ui/dialog";
import { compressImageForUpload } from "@/lib/catalog/client-compress";
import { kindFromName } from "@/lib/catalog/media-sniff";
import {
  IMAGE_PICK_LIMIT_MB,
  pickedTooLargeText,
  UPLOAD_ACCEPT,
  UPLOAD_LIMIT_MB,
  uploadErrorText,
  type UploadKind,
} from "@/lib/catalog/upload-copy";
import { DEFAULT_DEPTH_ELLIPSE, type DepthEllipse } from "@/lib/catalog/depth-field";
import {
  DEFAULT_STAGE_SCALE,
  stageFrameStyle,
} from "@/lib/catalog/image-focal";
import { PRODUCT_MEDIA_SLOTS } from "@/lib/catalog/media-slots";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { isStaleBuild, reloadOnce } from "@/lib/ui/build-watch";
import { cn } from "@/lib/utils";

type Row = {
  id: string;
  path: string;
  altAr: string;
  altEn: string;
  sortOrder: number;
  kind?: string;
  slot?: string;
  focalX?: number;
  focalY?: number;
  stageScale?: number;
  focusRx?: number;
  focusRy?: number;
  focusRot?: number;
  feather?: number;
  blurPath?: string | null;
};
type Slot = (typeof PRODUCT_MEDIA_SLOTS)[number];

const LIMIT = UPLOAD_LIMIT_MB;
const ACCEPT = UPLOAD_ACCEPT;
const FORMAT_HINT: Record<UploadKind, string> = {
  image: "JPG · PNG · WebP · AVIF",
  video: "MP4 · WebM",
  audio: "MP3 · M4A · WAV · AAC · OGG · FLAC",
};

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
  const [focal, setFocal] = useState<Row | null>(null);
  const [focalDraft, setFocalDraft] = useState<DepthEllipse>(DEFAULT_DEPTH_ELLIPSE);
  const [stageScaleDraft, setStageScaleDraft] = useState(DEFAULT_STAGE_SCALE);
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

  /** Says what went wrong and what to do, for the kind of file in that place. */
  const why = (code: string | undefined, kind: UploadKind) =>
    uploadErrorText(code, kind, ar, { minLongSide: 600, max: 8 });

  /** Network or version trouble is told apart from a refusal, and never blanks the page. */
  async function guard<T extends { ok: boolean; error?: string }>(
    fn: () => Promise<T>,
    done: string,
    kind: UploadKind = "image",
    name?: string
  ): Promise<boolean> {
    try {
      const res = await fn();
      if (!res.ok) {
        const text = why(res.error, kind);
        toast.error(name ? `${name}: ${text}` : text, { duration: 12000 });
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
    // Pictures are shrunk in the browser first, so only the result has to fit the limit.
    const pickLimit = slot.kind === "image" ? IMAGE_PICK_LIMIT_MB : LIMIT[slot.kind];
    if (raw.size > pickLimit * 1024 * 1024) {
      toast.error(`${raw.name}: ${pickedTooLargeText(slot.kind, ar)}`, { duration: 12000 });
      return;
    }
    setBusy((b) => ({ ...b, [slot.id]: slot.kind === "image" ? URL.createObjectURL(raw) : "1" }));
    const file = slot.kind === "image" ? await compressImageForUpload(raw) : raw;
    if (file.size > LIMIT[slot.kind] * 1024 * 1024) {
      toast.error(`${raw.name}: ${why("SIZE", slot.kind)}`, { duration: 12000 });
      setBusy((b) => {
        const { [slot.id]: was, ...rest } = b;
        if (was?.startsWith("blob:")) URL.revokeObjectURL(was);
        return rest;
      });
      return;
    }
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
    await guard(() => attachProductImageAction(null, fd), L("حُفظ الملف", "Saved"), slot.kind, raw.name);
    setBusy((b) => {
      const { [slot.id]: was, ...rest } = b;
      if (was?.startsWith("blob:")) URL.revokeObjectURL(was);
      return rest;
    });
  }

  /** Several files at once: each goes to the next empty place of its kind. */
  async function many(files: File[], first: Slot) {
    const kindOf = (f: File) =>
      f.type.startsWith("video") ? "video" : f.type.startsWith("audio") ? "audio" : f.type.startsWith("image") ? "image" : (kindFromName(f.name) ?? "image");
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
    // pictures that came with the site (not uploaded here) cannot be sealed
    const own = Boolean(media?.path.startsWith("/uploads/"));
    const notOwn = L("هذه صورة من صور الموقع الأصلية: استبدلها برفع صورة لتفعيل الختم", "A built-in picture: replace it with an upload to seal it");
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
          <img
            src={shown}
            alt={media?.altAr || label}
            className="ro-stage-fit"
            style={stageFrameStyle(
              media?.focalX ?? 50,
              media?.focalY ?? 50,
              media?.stageScale ?? DEFAULT_STAGE_SCALE
            )}
          />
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
            <em dir="ltr">{FORMAT_HINT[slot.kind]}</em>
          </button>
        )}
        {working ? (
          <span className="rad-mdb-busy" role="status">
            <LoaderCircle className="size-6 animate-spin" aria-hidden />{" "}
            {dict.imagesUploading}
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
                  <button type="button" className="txt" onClick={() => setEdit(media)} aria-label={`${L("النص البديل", "Alt text")}: ${label}`}>
                    ALT
                  </button>
                  <button
                    type="button"
                    title={L("تحجيم وموضع العرض", "Zoom and place on plate")}
                    aria-label={`${L("تحجيم وموضع العرض", "Zoom and place on plate")}: ${label}`}
                    onClick={() => {
                      setFocal(media);
                      setFocalDraft({
                        focalX: media.focalX ?? DEFAULT_DEPTH_ELLIPSE.focalX,
                        focalY: media.focalY ?? DEFAULT_DEPTH_ELLIPSE.focalY,
                        focusRx: media.focusRx ?? DEFAULT_DEPTH_ELLIPSE.focusRx,
                        focusRy: media.focusRy ?? DEFAULT_DEPTH_ELLIPSE.focusRy,
                        focusRot: media.focusRot ?? DEFAULT_DEPTH_ELLIPSE.focusRot,
                        feather: media.feather ?? DEFAULT_DEPTH_ELLIPSE.feather,
                      });
                      setStageScaleDraft(media.stageScale ?? DEFAULT_STAGE_SCALE);
                    }}
                  >
                    <Crosshair className="size-4" strokeWidth={1.5} aria-hidden />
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
        body={L("يختفي من صفحة المنتج فوراً. يُحفظ في سلة الاستعادة ويمكن للدعم الفني إعادته.", "It leaves the product page now. It is kept in the restore bin and support can bring it back.")}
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
      <Dialog
        open={focal !== null}
        onClose={() => setFocal(null)}
        title={L("الجزء الظاهر في إطار العميل", "What the customer frame shows")}
        size="lg"
      >
        {focal ? (
          <div className="space-y-6">
            <ImageFocalEditor
              path={focal.path}
              alt={focal.altAr || focal.altEn || ""}
              focalX={focalDraft.focalX}
              focalY={focalDraft.focalY}
              stageScale={stageScaleDraft}
              onChange={({ focalX, focalY, stageScale }) => {
                setFocalDraft((d) => ({ ...d, focalX, focalY }));
                setStageScaleDraft(stageScale);
              }}
              labels={{
                drag: L(
                  "اسحب العود داخل إطار 4:5، وبكرة الفأرة أو شريط الزوم للتكبير/التصغير — نفس إطار الموقع. المعاينات أدناه تطابق الكمبيوتر والجوال وبطاقة الكتالوج.",
                  "Drag the oud inside the 4:5 frame; use the wheel or zoom slider — same plate as the live site. Previews match desktop, mobile, and the catalog card."
                ),
                reset: L("توسيط و100%", "Center · 100%"),
                preview: L("كما سيظهر على الموقع", "Exactly as on the site"),
                desktop: L("كمبيوتر — صفحة المنتج", "Desktop — product page"),
                mobile: L("جوال — صفحة المنتج", "Mobile — product page"),
                catalog: L("بطاقة الكتالوج", "Catalog card"),
                zoom: L("حجم العود على الخلفية", "Oud size on the plate"),
                zoomIn: L("تكبير", "Zoom in"),
                zoomOut: L("تصغير", "Zoom out"),
              }}
            />
            <div className="border-t border-[var(--rad-line)] pt-4">
              <ImageDepthEllipseEditor
                path={focal.path}
                blurPath={focal.blurPath}
                alt={focal.altAr || focal.altEn || ""}
                value={focalDraft}
                onChange={setFocalDraft}
                labels={{
                  help: L(
                    "اختياري — البيضاوي يحدد الجزء الحاد؛ الباقي يذوب في نسخة مموّهة من نفس الصورة.",
                    "Optional — the ellipse keeps the sharp subject; the rest dissolves into a blurred copy."
                  ),
                  reset: L("افتراضي العمق", "Depth defaults"),
                  rx: L("عرض البيضاوي", "Ellipse width"),
                  ry: L("ارتفاع البيضاوي", "Ellipse height"),
                  rot: L("الدوران", "Rotation"),
                  feather: L("نعومة الحافة", "Edge feather"),
                }}
              />
            </div>
            <button
              type="button"
              className="rad-btn rad-pri rad-sm"
              disabled={pending}
              onClick={() => {
                const row = focal;
                const focalFd = new FormData();
                focalFd.set("imageId", row.id);
                focalFd.set("productId", productId);
                focalFd.set("focalX", String(focalDraft.focalX));
                focalFd.set("focalY", String(focalDraft.focalY));
                focalFd.set("stageScale", String(stageScaleDraft));
                const depthFd = new FormData();
                depthFd.set("imageId", row.id);
                depthFd.set("productId", productId);
                depthFd.set("focalX", String(focalDraft.focalX));
                depthFd.set("focalY", String(focalDraft.focalY));
                depthFd.set("focusRx", String(focalDraft.focusRx));
                depthFd.set("focusRy", String(focalDraft.focusRy));
                depthFd.set("focusRot", String(focalDraft.focusRot));
                depthFd.set("feather", String(focalDraft.feather));
                start(async () => {
                  const done = await guard(async () => {
                    const a = await updateProductImageFocalAction(focalFd);
                    if (!a.ok) return a;
                    return updateProductImageDepthEllipseAction(depthFd);
                  }, L("حُفظ الإطار والعمق", "Frame and depth saved"));
                  if (done) setFocal(null);
                });
              }}
            >
              {L("حفظ", "Save")}
            </button>
          </div>
        ) : null}
      </Dialog>
    </div>
  );
}
