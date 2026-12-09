/** Everything the product stage shows, for the store and for the trader portal. */
import {
  DEFAULT_DEPTH_ELLIPSE,
  isDepthFieldPresentation,
  type DepthEllipse,
} from "@/lib/catalog/depth-field";
import { imageTone, type ImageTone } from "@/lib/catalog/image-tone";
import { slotMeta } from "@/lib/catalog/media-slots";
import { oudParams, type OudParams } from "@/lib/catalog/oud-geometry";
import { omitOudAnatomy } from "@/lib/catalog/oud-anatomy";
import { collectOudSpecItems, parseOudSpecs, type OudSpecItem } from "@/lib/catalog/oud-specs";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { localizedName } from "@/lib/utils";

export type PieceView = {
  /** Original photograph — used for open/zoom. */
  path: string;
  /** Optional low-res blur plate for depth_field (same photo). */
  blurPath: string | null;
  alt: string;
  label: string;
  note: string | null;
  tone: ImageTone;
  ellipse: DepthEllipse;
  /** Brand-stage / contain zoom (% of natural fit). */
  stageScale: number;
};

/** How the storefront frames photographs. */
export type PiecePresentation = "default" | "depth_field" | "brand_stage";

export type Piece = {
  id: string;
  slug: string;
  name: string;
  modelName: string;
  modelNumber: string;
  category: string;
  categorySlug: string | null;
  isOud: boolean;
  presentation: PiecePresentation;
  views: PieceView[];
  video: string | null;
  audio: string | null;
  description: string;
  extras: string[];
  specs: (OudSpecItem & { label: string })[];
  /** Geometry for the 3D model, when the piece has any oud details. */
  oud: OudParams | null;
};

export function piecePresentationFromProduct(
  mediaPresentation: string | null | undefined
): PiecePresentation {
  if (isDepthFieldPresentation(mediaPresentation)) return "depth_field";
  if ((mediaPresentation ?? "").trim() === "brand_stage") return "brand_stage";
  return "default";
}

/** @deprecated Prefer piecePresentationFromProduct(mediaPresentation). */
export function piecePresentationForSlug(_slug: string): PiecePresentation {
  return "default";
}

/** Filled-in-for-now texts are not content. */
export { meaningful } from "@/lib/catalog/meaningful";
import { meaningful } from "@/lib/catalog/meaningful";

type Row = {
  id: string;
  slug: string;
  nameAr: string;
  nameEn: string;
  modelNameAr?: string | null;
  modelNameEn?: string | null;
  modelNumber?: string | null;
  descriptionAr: string;
  descriptionEn: string;
  specsTextAr: string;
  specsTextEn: string;
  oudSpecs: unknown;
  mediaPresentation?: string | null;
  showOudAnatomy?: boolean | null;
  shippingClass?: string | null;
  category: { nameAr: string; nameEn: string; slug: string } | null;
  images: {
    path: string;
    altAr: string;
    altEn: string;
    kind: string;
    slot: string;
    focalX?: number;
    focalY?: number;
    stageScale?: number;
    focusRx?: number;
    focusRy?: number;
    focusRot?: number;
    feather?: number;
    blurPath?: string | null;
    stagePath?: string | null;
  }[];
};

/** Which wood a view is about, so the caption says something true of that picture. */
const VIEW_SPEC: Record<string, OudSpecItem["key"][]> = {
  hero: ["face"],
  back: ["back"],
  side: ["faceDepth", "finish"],
  detail: ["fingerboard", "pegs"],
  full: ["stringLength"],
};

export async function buildPiece(row: Row, locale: Locale, dict: Dictionary): Promise<Piece> {
  const ar = locale === "ar";
  const name = localizedName(locale, row.nameAr, row.nameEn) || row.slug;
  const copy = dict.product.oudSpecs;
  const omit = omitOudAnatomy({
    showOudAnatomy: row.showOudAnatomy,
    shippingClass: row.shippingClass,
    category: row.category,
  });
  const specs = omit
    ? []
    : collectOudSpecItems(
        parseOudSpecs(row.oudSpecs),
        locale,
        copy.mm,
        copy.standardNeckYes,
        copy.standardNeckNo,
        { fixed: copy.bridgeMountFixed, floating: copy.bridgeMountFloating }
      ).map((s) => ({ ...s, label: copy[s.key] }));
  const modelName = localizedName(locale, row.modelNameAr ?? "", row.modelNameEn ?? "");
  const modelNumber = (row.modelNumber ?? "").trim();
  const presentation = piecePresentationFromProduct(row.mediaPresentation);
  // One path → one view; never show the same file twice in the gallery.
  const pictures = row.images.filter((i) => i.kind === "image").filter((i, _, all) => {
    const first = all.find((x) => x.path === i.path);
    return first === i;
  });
  const views = await Promise.all(
    pictures.map(async (i, n) => {
      const slot = slotMeta(i.slot);
      const fact = (VIEW_SPEC[i.slot] ?? []).map((k) => specs.find((s) => s.key === k)).find(Boolean);
      const ellipse: DepthEllipse = {
        focalX: i.focalX ?? DEFAULT_DEPTH_ELLIPSE.focalX,
        focalY: i.focalY ?? DEFAULT_DEPTH_ELLIPSE.focalY,
        focusRx: i.focusRx ?? DEFAULT_DEPTH_ELLIPSE.focusRx,
        focusRy: i.focusRy ?? DEFAULT_DEPTH_ELLIPSE.focusRy,
        focusRot: i.focusRot ?? DEFAULT_DEPTH_ELLIPSE.focusRot,
        feather: i.feather ?? DEFAULT_DEPTH_ELLIPSE.feather,
      };
      return {
        path: i.path,
        blurPath: i.blurPath?.trim() || null,
        alt: localizedName(locale, i.altAr, i.altEn) || `${name} — ${n + 1}`,
        label: slot ? (ar ? slot.labelAr : slot.labelEn) : ar ? `لقطة ${n + 1}` : `View ${n + 1}`,
        note: fact ? `${fact.label}: ${fact.value}` : null,
        tone: await imageTone(i.path),
        ellipse,
        stageScale: i.stageScale ?? 100,
      };
    })
  );
  const pick = (a: string, e: string) => meaningful(ar ? a : e) || meaningful(ar ? e : a);
  const oud = omit || specs.length === 0 ? null : oudParams(row.oudSpecs);
  if (oud && (modelName || modelNumber)) {
    oud.mark = { name: modelName, number: modelNumber };
  }
  return {
    id: row.id,
    slug: row.slug,
    name,
    modelName,
    modelNumber,
    category: row.category ? localizedName(locale, row.category.nameAr, row.category.nameEn) : "",
    categorySlug: row.category?.slug ?? null,
    isOud: omit ? false : Boolean(row.category?.slug.includes("oud")) || specs.length > 0,
    presentation,
    views,
    video: row.images.find((i) => i.kind === "video")?.path ?? null,
    audio: row.images.find((i) => i.kind === "audio")?.path ?? null,
    description: pick(row.descriptionAr, row.descriptionEn),
    extras: omit
      ? []
      : pick(row.specsTextAr, row.specsTextEn)
          .split(/\r?\n|•/)
          .map((l) => meaningful(l.replace(/^[-–*]\s*/, "")))
          .filter((l, i, all) => l && all.indexOf(l) === i),
    specs,
    oud,
  };
}
