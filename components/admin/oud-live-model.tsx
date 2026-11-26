"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle, ScanLine, Undo2 } from "lucide-react";
import { toast } from "sonner";
import { setProductFaceModelAction } from "@/app/actions";
import { OudViewer, type OudDim, type OudPose, type OudViewerHandle } from "@/components/oud3d/oud-viewer";
import { oudParams } from "@/lib/catalog/oud-geometry";
import { oudSpecsFromFormData, type OudFaceModel, type OudSpecs } from "@/lib/catalog/oud-specs";

const FIELD: [OudDim["key"], keyof NonNullable<OudSpecs["measures"]>][] = [
  ["W", "faceWidthMm"],
  ["D", "faceDepthMm"],
  ["L", "faceLengthMm"],
  ["N", "neckLengthMm"],
  ["S", "stringLengthMm"],
];

/**
 * The piece studio's model: what the customer will see, following the fields
 * of the form around it. Its soundboard is drawn from the measures, or read
 * from a straight photograph of the piece's own face.
 */
export function OudLiveModel({
  ar,
  productId,
  studio,
}: {
  ar: boolean;
  productId?: string;
  studio?: { face: OudFaceModel | null; pictures: { id: string; path: string; label: string }[] };
}) {
  const L = (a: string, e: string) => (ar ? a : e);
  const router = useRouter();
  const root = useRef<HTMLDivElement>(null);
  const viewer = useRef<OudViewerHandle>(null);
  const [specs, setSpecs] = useState<OudSpecs | null>(null);
  const [pose, setPose] = useState<OudPose | null>("face");
  const [pick, setPick] = useState(studio?.face?.source ?? studio?.pictures[0]?.id ?? "");
  const [working, start] = useTransition();

  useEffect(() => {
    const form = root.current?.closest("form");
    if (!form) return;
    let timer = 0;
    const read = () => setSpecs(oudSpecsFromFormData(new FormData(form)));
    const later = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(read, 350);
    };
    read();
    form.addEventListener("input", later);
    form.addEventListener("change", later);
    return () => {
      window.clearTimeout(timer);
      form.removeEventListener("input", later);
      form.removeEventListener("change", later);
    };
  }, []);

  const face = studio?.face ?? null;
  const params = useMemo(() => oudParams({ ...(specs ?? {}), ...(face ? { face } : {}) }), [specs, face]);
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

  const run = (imageId: string) => {
    if (!productId) return;
    const fd = new FormData();
    fd.set("productId", productId);
    fd.set("imageId", imageId);
    start(async () => {
      try {
        const res = await setProductFaceModelAction(fd);
        if (!res.ok) {
          toast.error(
            res.error === "FACE_NOT_READ" || res.error === "NOTHING_FOUND"
              ? L("لم نستطع قراءة الوجه من هذه الصورة. استخدم صورة مستقيمة للوجه كاملاً مع الزند.", "The face could not be read. Use a straight photograph of the whole face with the neck.")
              : res.error === "ENGINE"
                ? L("محرك الاستوديو غير جاهز على الخادم.", "The studio engine is not ready on the server.")
                : L("تعذّر ذلك، أعد المحاولة.", "That did not work; try again.")
          );
          return;
        }
        toast.success(imageId ? L("صار وجه النموذج من صورة القطعة", "The model now wears the piece's own face") : L("عاد الوجه المرسوم", "Back to the drawn face"));
        router.refresh();
      } catch {
        toast.error(L("تعذّر الاتصال، لم يتغيّر شيء.", "No connection; nothing changed."));
      }
    });
  };

  return (
    <div ref={root} className="rad-oudlive">
      <OudViewer
        ref={viewer}
        params={params}
        dims={dims}
        showDims
        focus={null}
        focusDim={null}
        compare={false}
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
          : L("هكذا يراه الزائر. يتغيّر مع كل مقاس أو خشب تكتبه.", "What visitors see. It follows every measure and wood you type.")}
      </p>

      {productId && studio ? (
        <section className="rad-oudlive__face" aria-labelledby="oud-face-title">
          <h4 id="oud-face-title">{L("وجه النموذج", "The model's face")}</h4>
          <p>
            {face
              ? L("الوجه مأخوذ من صورة القطعة: شكله وشمسياته ورقمته وفرسه كما هي.", "The face comes from the piece's photograph: its outline, roses, guard and bridge as they are.")
              : L(
                  "الوجه مرسوم من المقاسات. لتطابق القطعة تماماً، اختر صورة مستقيمة للوجه كاملاً مع الزند، يُفرَّغ منها الوجه ويُركَّب على النموذج.",
                  "The face is drawn from the measures. To match the piece exactly, choose a straight photograph of the whole face with its neck: the face is cut from it and laid on the model."
                )}
          </p>
          {studio.pictures.length ? (
            <div className="rad-oudlive__pick" role="radiogroup" aria-label={L("صورة الوجه", "Face photograph")}>
              {studio.pictures.map((pic) => (
                <label key={pic.id} className={pick === pic.id ? "is-on" : undefined}>
                  <input type="radio" name="oudFacePick" value={pic.id} checked={pick === pic.id} onChange={() => setPick(pic.id)} />
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={pic.path} alt="" />
                  <span>{pic.label}</span>
                </label>
              ))}
            </div>
          ) : (
            <p className="rad-oudlive__none">{L("ارفع صورة الوجه في قسم الوسائط أولاً.", "Upload the face photograph under Media first.")}</p>
          )}
          <div className="rad-oudlive__acts">
            <button type="button" className="rad-btn rad-pri rad-sm" disabled={working || !pick} onClick={() => run(pick)}>
              {working ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : <ScanLine className="size-4" strokeWidth={1.5} aria-hidden />}
              {working ? L("يقرأ الوجه…", "Reading the face…") : face ? L("أعد القراءة", "Read again") : L("اقرأ الوجه من الصورة", "Read the face")}
            </button>
            {face ? (
              <button type="button" className="rad-btn rad-gh rad-sm" disabled={working} onClick={() => run("")}>
                <Undo2 className="size-4" strokeWidth={1.5} aria-hidden /> {L("الوجه المرسوم", "Drawn face")}
              </button>
            ) : null}
          </div>
        </section>
      ) : null}
    </div>
  );
}
