"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { OudViewer, type OudDim, type OudPose, type OudViewerHandle } from "@/components/oud3d/oud-viewer";
import { oudParams } from "@/lib/catalog/oud-geometry";
import { oudSpecsFromFormData, type OudSpecs } from "@/lib/catalog/oud-specs";

/** Fields of the form that steer the view: a measure lights its line, the roses turn the face to the eye. */
const DIM_OF: Record<string, OudDim["key"]> = {
  oudFaceWidthMm: "W",
  oudFaceDepthMm: "D",
  oudFaceLengthMm: "L",
  oudNeckLengthMm: "N",
  oudStringLengthMm: "S",
};
const POSE_OF_DIM: Partial<Record<OudDim["key"], OudPose>> = { D: "side" };

const FIELD: [OudDim["key"], keyof NonNullable<OudSpecs["measures"]>][] = [
  ["W", "faceWidthMm"],
  ["D", "faceDepthMm"],
  ["L", "faceLengthMm"],
  ["N", "neckLengthMm"],
  ["S", "stringLengthMm"],
];

/** What the customer will see, following the fields of the form around it. */
export function OudLiveModel({ ar }: { ar: boolean }) {
  const L = (a: string, e: string) => (ar ? a : e);
  const root = useRef<HTMLDivElement>(null);
  const viewer = useRef<OudViewerHandle>(null);
  const [specs, setSpecs] = useState<OudSpecs | null>(null);
  const [mark, setMark] = useState<{ name: string; number: string }>({ name: "", number: "" });
  const [pose, setPose] = useState<OudPose | null>("three");
  const [focusDim, setFocusDim] = useState<OudDim["key"] | null>(null);
  const [changed, setChanged] = useState(false);

  useEffect(() => {
    const form = root.current?.closest("form");
    if (!form) return;
    let frame = 0;
    let flash = 0;
    const read = () => {
      const data = new FormData(form);
      setSpecs(oudSpecsFromFormData(data));
      const nameAr = String(data.get("modelNameAr") ?? "").trim();
      const nameEn = String(data.get("modelNameEn") ?? "").trim();
      setMark({
        name: ar ? nameAr || nameEn : nameEn || nameAr,
        number: String(data.get("modelNumber") ?? "").trim(),
      });
    };
    // next frame: the oud follows the keys as they are typed
    const later = (e: Event) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(read);
      const n = (e.target as HTMLInputElement | null)?.name ?? "";
      if (n.startsWith("oud") || n.startsWith("model")) {
        setChanged(true);
        window.clearTimeout(flash);
        flash = window.setTimeout(() => setChanged(false), 900);
      }
    };
    const turn = (p: OudPose) => {
      setPose(p);
      viewer.current?.pose(p);
    };
    const focusIn = (e: FocusEvent) => {
      const n = (e.target as HTMLInputElement | null)?.name ?? "";
      const d = DIM_OF[n];
      if (d) {
        setFocusDim(d);
        turn(POSE_OF_DIM[d] ?? "face");
      } else if (n.startsWith("oudRose")) {
        setFocusDim(null);
        turn("face");
      }
    };
    const focusOut = (e: FocusEvent) => {
      const n = (e.relatedTarget as HTMLInputElement | null)?.name ?? "";
      if (!DIM_OF[n]) setFocusDim(null);
    };
    read();
    form.addEventListener("input", later);
    form.addEventListener("change", later);
    form.addEventListener("focusin", focusIn);
    form.addEventListener("focusout", focusOut);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(flash);
      form.removeEventListener("input", later);
      form.removeEventListener("change", later);
      form.removeEventListener("focusin", focusIn);
      form.removeEventListener("focusout", focusOut);
    };
  }, [ar]);

  const params = useMemo(() => {
    const p = oudParams(specs);
    if (mark.name || mark.number) p.mark = mark;
    return p;
  }, [specs, mark]);
  const typed = specs?.measures ?? {};
  const dims: OudDim[] = FIELD.filter(([k, f]) => typed[f] != null && params.given.includes(k)).map(([k, f]) => ({
    key: k,
    text: `${typed[f]} ${ar ? "مم" : "mm"}`,
  }));
  const odd = FIELD.filter(([k, f]) => typed[f] != null && !params.given.includes(k)).length;
  const poses: [OudPose, string][] = [
    ["three", L("مجسّم", "Model")],
    ["face", L("الوجه", "Face")],
    ["side", L("الجانب", "Side")],
    ["back", L("الظهر", "Back")],
    ["apart", L("تفكيك", "Apart")],
  ];

  return (
    <div ref={root} className="rad-oudlive" data-changed={changed || undefined}>
      <p className="rad-oudlive__kicker">
        <span aria-hidden />
        {L("معاينة حيّة", "Live preview")}
      </p>
      <OudViewer
        ref={viewer}
        params={params}
        dims={dims}
        showDims
        focus={null}
        focusDim={focusDim}
        compare
        steady
        intro={false}
        label={L("معاينة العود بالمقاسات المدخلة", "Preview at the entered measures")}
        onPose={setPose}
      />
      <div role="group" aria-label={L("زوايا العرض", "Views")}>
        {poses.map(([p, l]) => (
          <button
            key={p}
            type="button"
            aria-pressed={pose === p}
            onClick={() => {
              setPose(p);
              viewer.current?.pose(p);
            }}
          >
            {l}
          </button>
        ))}
      </div>
      <p role="status">
        {odd
          ? L("أحد المقاسات خارج المعقول لعود، فلم يُستخدم في الرسم. تأكد أنه بالمليمتر.", "One measure is outside what an oud can be and is not drawn. Check it is in millimetres.")
          : L("يتغيّر مع كل رقم تكتبه. الخط المتقطّع هو العود المعتاد للمقارنة.", "It changes with every number you type. The dashed line is a common oud, for comparison.")}
      </p>

    </div>
  );
}
