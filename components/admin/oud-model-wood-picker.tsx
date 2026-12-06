"use client";

import { useEffect, useRef, useState } from "react";
import {
  DEFAULT_WOOD_SHADE,
  OUD_WOOD_IDS,
  OUD_WOOD_LOOK,
  OUD_WOOD_SHADES,
  shadeHex,
  type OudWood,
  type OudWoodShade,
} from "@/lib/catalog/oud-wood-look";
import { cn } from "@/lib/utils";

/**
 * Visual wood family + shade for the 3D teardown only.
 * Does not replace the bilingual wood labels shown on the storefront.
 */
export function OudModelWoodPicker({
  ar,
  back,
  face,
  shade,
  labels,
}: {
  ar: boolean;
  back: "" | OudWood;
  face: "" | OudWood;
  shade: "" | OudWoodShade;
  labels: {
    title: string;
    hint: string;
    bowl: string;
    face: string;
    depth: string;
    auto: string;
  };
}) {
  const root = useRef<HTMLDivElement>(null);
  const skipNotify = useRef(true);
  const [bowl, setBowl] = useState<"" | OudWood>(back);
  const [soundboard, setSoundboard] = useState<"" | OudWood>(face);
  const [depth, setDepth] = useState<OudWoodShade>(shade || DEFAULT_WOOD_SHADE);

  useEffect(() => {
    if (skipNotify.current) {
      skipNotify.current = false;
      return;
    }
    const form = root.current?.closest("form");
    form?.dispatchEvent(new Event("input", { bubbles: true }));
    form?.dispatchEvent(new Event("change", { bubbles: true }));
  }, [bowl, soundboard, depth]);

  const previewWood = bowl || soundboard || "walnut";

  return (
    <div
      ref={root}
      className="space-y-4 rounded-[0.95rem] border border-[var(--rad-line)] bg-[color-mix(in_srgb,var(--rad-sunken)_55%,transparent)] p-3.5 sm:p-4"
    >
      <input type="hidden" name="oudModelWoodBack" value={bowl} />
      <input type="hidden" name="oudModelWoodFace" value={soundboard} />
      <input type="hidden" name="oudModelWoodShade" value={depth} />

      <div className="space-y-1">
        <p className="text-sm font-medium text-[var(--rad-tx)]">{labels.title}</p>
        <p className="text-xs leading-relaxed text-[var(--rad-tx2)]">{labels.hint}</p>
      </div>

      <WoodRow
        label={labels.bowl}
        value={bowl}
        autoLabel={labels.auto}
        ar={ar}
        onPick={setBowl}
      />
      <WoodRow
        label={labels.face}
        value={soundboard}
        autoLabel={labels.auto}
        ar={ar}
        onPick={setSoundboard}
      />

      <div className="space-y-2">
        <p className="text-xs text-[var(--rad-tx2)]">{labels.depth}</p>
        <div className="flex flex-wrap items-center gap-2">
          {OUD_WOOD_SHADES.map((s) => {
            const on = depth === s.id;
            return (
              <button
                key={s.id}
                type="button"
                title={ar ? s.labelAr : s.labelEn}
                aria-pressed={on}
                aria-label={ar ? s.labelAr : s.labelEn}
                onClick={() => setDepth(s.id)}
                className={cn(
                  "size-9 rounded-full border transition-[transform,box-shadow,border-color] duration-150",
                  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rad-ac,#8a52c4)]",
                  on
                    ? "scale-110 border-[var(--rad-tx)] shadow-[0_0_0_2px_color-mix(in_srgb,var(--rad-ac,#8a52c4)_55%,transparent)]"
                    : "border-[var(--rad-line)] hover:border-[var(--rad-tx2)]"
                )}
                style={{ background: shadeHex(OUD_WOOD_LOOK[previewWood].hex, s.factor) }}
              />
            );
          })}
          <span className="ms-1 text-xs text-[var(--rad-tx2)]">
            {ar
              ? OUD_WOOD_SHADES.find((s) => s.id === depth)?.labelAr
              : OUD_WOOD_SHADES.find((s) => s.id === depth)?.labelEn}
          </span>
        </div>
      </div>
    </div>
  );
}

function WoodRow({
  label,
  value,
  autoLabel,
  ar,
  onPick,
}: {
  label: string;
  value: "" | OudWood;
  autoLabel: string;
  ar: boolean;
  onPick: (w: "" | OudWood) => void;
}) {
  return (
    <div className="space-y-2">
      <p className="text-xs text-[var(--rad-tx2)]">{label}</p>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          aria-pressed={value === ""}
          onClick={() => onPick("")}
          className={cn(
            "rounded-full border px-2.5 py-1.5 text-[11px] transition-[border-color,background-color] duration-150",
            "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rad-ac,#8a52c4)]",
            value === ""
              ? "border-[var(--rad-ac,#8a52c4)] bg-[color-mix(in_srgb,var(--rad-ac,#8a52c4)_18%,transparent)] text-[var(--rad-tx)]"
              : "border-[var(--rad-line)] text-[var(--rad-tx2)] hover:border-[var(--rad-tx2)]"
          )}
        >
          {autoLabel}
        </button>
        {OUD_WOOD_IDS.map((id) => {
          const look = OUD_WOOD_LOOK[id];
          const on = value === id;
          return (
            <button
              key={id}
              type="button"
              title={ar ? look.labelAr : look.labelEn}
              aria-pressed={on}
              aria-label={ar ? look.labelAr : look.labelEn}
              onClick={() => onPick(id)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border pe-2.5 ps-1.5 py-1 text-[11px] transition-[transform,border-color] duration-150",
                "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rad-ac,#8a52c4)]",
                on
                  ? "border-[var(--rad-tx)] shadow-[0_0_0_2px_color-mix(in_srgb,var(--rad-ac,#8a52c4)_45%,transparent)]"
                  : "border-[var(--rad-line)] hover:border-[var(--rad-tx2)]"
              )}
            >
              <span
                className="size-5 rounded-full border border-black/15 shadow-inner"
                style={{ background: look.hex }}
                aria-hidden
              />
              <span className="text-[var(--rad-tx)]">{ar ? look.labelAr : look.labelEn}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
