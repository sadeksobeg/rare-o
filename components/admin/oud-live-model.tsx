"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { OudViewer, type OudDim, type OudPose, type OudViewerHandle } from "@/components/oud3d/oud-viewer";
import { oudParams } from "@/lib/catalog/oud-geometry";
import { oudSpecsFromFormData, type OudSpecs } from "@/lib/catalog/oud-specs";

const FIELD: [OudDim["key"], keyof NonNullable<OudSpecs["measures"]>][] = [
  ["W", "faceWidthMm"],
  ["D", "faceDepthMm"],
  ["L", "faceLengthMm"],
  ["N", "neckLengthMm"],
  ["S", "stringLengthMm"],
];

/** What the customer will see, following the fields of the form around it. */
export function OudLiveModel({ ar }: { ar: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  const viewer = useRef<OudViewerHandle>(null);
  const [specs, setSpecs] = useState<OudSpecs | null>(null);
  const [pose, setPose] = useState<OudPose | null>("three");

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

  const params = useMemo(() => oudParams(specs), [specs]);
  const typed = specs?.measures ?? {};
  const dims: OudDim[] = FIELD.filter(([k, f]) => typed[f] != null && params.given.includes(k)).map(([k, f]) => ({
    key: k,
    text: `${typed[f]} ${ar ? "مم" : "mm"}`,
  }));
  const odd = FIELD.filter(([k, f]) => typed[f] != null && !params.given.includes(k)).length;
  const poses: [OudPose, string][] = [
    ["three", ar ? "مجسّم" : "Model"],
    ["face", ar ? "الوجه" : "Face"],
    ["side", ar ? "الجانب" : "Side"],
    ["back", ar ? "الظهر" : "Back"],
    ["apart", ar ? "تفكيك" : "Apart"],
  ];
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
        label={ar ? "معاينة العود بالمقاسات المدخلة" : "Preview at the entered measures"}
        onPose={setPose}
      />
      <div role="group" aria-label={ar ? "زوايا العرض" : "Views"}>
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
          ? ar
            ? "أحد المقاسات خارج المعقول لعود، فلم يُستخدم في الرسم. تأكد أنه بالمليمتر."
            : "One measure is outside what an oud can be and is not drawn. Check it is in millimetres."
          : ar
            ? "هكذا يراه الزائر. يتغيّر مع كل مقاس أو خشب تكتبه."
            : "What visitors see. It follows every measure and wood you type."}
      </p>
    </div>
  );
}
