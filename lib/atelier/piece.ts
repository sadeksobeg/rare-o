import { oudParams } from "@/lib/catalog/oud-geometry";
import { imageTone } from "@/lib/catalog/image-tone";
import {
  collectOudSpecItems,
  type OudSpecs,
} from "@/lib/catalog/oud-specs";
import { DEFAULT_DEPTH_ELLIPSE } from "@/lib/catalog/depth-field";
import type { Piece } from "@/lib/catalog/piece";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { pieceCopy } from "@/lib/storefront/piece-copy";
import { ATHEER_CHAMP_SPECS } from "@/lib/atelier/defaults";
import type { AtelierRow } from "@/lib/atelier/service";

function pick(locale: Locale, ar: string, en: string) {
  const a = ar.trim();
  const e = en.trim();
  if (locale === "ar") return a || e;
  return e || a;
}

/** Build Piece for anatomy/specs — oudSpecs only (no modelWood override). */
export async function buildAtelierPiece(
  row: AtelierRow,
  locale: Locale,
  dict: Dictionary
): Promise<{ piece: Piece; copy: ReturnType<typeof pieceCopy> }> {
  const copy = pieceCopy(locale);
  const oudCopy = dict.product.oudSpecs;

  // Source of truth: oudSpecs → oudParams. No modelWood override.
  // RO-ATH-01 always uses locked atelier measures (370 / 195 / 490 / 200 / 600).
  const baseSpecs = row.oudSpecs as OudSpecs | null;
  const specsForGeom: OudSpecs | null = baseSpecs
    ? {
        ...baseSpecs,
        modelWood: undefined,
        measures:
          row.modelNumber === "RO-ATH-01"
            ? { ...ATHEER_CHAMP_SPECS.measures }
            : baseSpecs.measures,
      }
    : row.modelNumber === "RO-ATH-01"
      ? { ...ATHEER_CHAMP_SPECS, modelWood: undefined }
      : null;

  const specs = collectOudSpecItems(
    specsForGeom,
    locale,
    oudCopy.mm,
    oudCopy.standardNeckYes,
    oudCopy.standardNeckNo,
    { fixed: oudCopy.bridgeMountFixed, floating: oudCopy.bridgeMountFloating }
  ).map((s) => ({ ...s, label: oudCopy[s.key] }));

  const name = pick(locale, row.modelNameAr, row.modelNameEn) || row.modelNumber;
  const modelName = pick(locale, row.modelNameAr, row.modelNameEn);
  const paths = [row.heroImagePath, ...row.gallery]
    .filter((p) => p.trim().startsWith("/uploads/"))
    .filter((p, i, all) => all.indexOf(p) === i);

  const views = await Promise.all(
    paths.map(async (path, i) => ({
      path,
      blurPath: null as string | null,
      alt: `${name} — ${i + 1}`,
      label: locale === "ar" ? `لقطة ${i + 1}` : `View ${i + 1}`,
      note: null as string | null,
      tone: await imageTone(path),
      ellipse: { ...DEFAULT_DEPTH_ELLIPSE },
      stageScale: 100,
    }))
  );

  const oud = specs.length || specsForGeom ? oudParams(specsForGeom) : null;
  if (oud && (modelName || row.modelNumber)) {
    oud.mark = { name: modelName, number: row.modelNumber };
  }

  const piece: Piece = {
    id: row.id,
    slug: row.modelNumber.toLowerCase() || row.id,
    name,
    modelName,
    modelNumber: row.modelNumber,
    category: locale === "ar" ? "طلب صناعة خاص" : "Bespoke commission",
    categorySlug: null,
    isOud: true,
    presentation: "brand_stage",
    views,
    video: null,
    audio: null,
    description: pick(locale, row.workshopNoteAr, row.workshopNoteEn),
    extras: [],
    specs,
    oud,
  };

  return { piece, copy };
}
