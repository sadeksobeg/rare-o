import { prisma } from "@/lib/db/prisma";
import { binRecord } from "@/lib/ops/recycle";
import type { PromoBandUpsertInput } from "@/lib/validation/schemas";

export async function listPromoBandsForAdmin() {
  return prisma.promoBand.findMany({
    orderBy: [{ sortOrder: "asc" }, { updatedAt: "desc" }],
  });
}

export async function getPromoBandById(id: string) {
  return prisma.promoBand.findUnique({ where: { id } });
}

/** Published slides inside their optional date window, for one audience (the store or the traders). */
export async function listActivePromoBands(audience: "public" | "trader" = "public") {
  const now = new Date();
  const rows = await prisma.promoBand.findMany({
    where: { status: "published", audience: { in: [audience, "both"] } },
    orderBy: [{ sortOrder: "asc" }, { updatedAt: "desc" }],
  });
  return rows.filter((b) => {
    if (b.startsAt && b.startsAt > now) return false;
    if (b.endsAt && b.endsAt < now) return false;
    return true;
  });
}

export async function createPromoBand(input: PromoBandUpsertInput) {
  return prisma.promoBand.create({
    data: {
      slug: input.slug,
      titleAr: input.titleAr,
      titleEn: input.titleEn,
      bodyAr: input.bodyAr,
      bodyEn: input.bodyEn,
      ctaLabelAr: input.ctaLabelAr,
      ctaLabelEn: input.ctaLabelEn,
      href: input.href,
      tone: input.tone,
      imagePath: input.imagePath,
      sortOrder: input.sortOrder,
      status: input.status,
      startsAt: input.startsAt,
      endsAt: input.endsAt,
      audience: input.audience,
      theme: input.theme,
      layout: input.layout,
      eyebrowAr: input.eyebrowAr,
      eyebrowEn: input.eyebrowEn,
      countdown: input.countdown,
    },
  });
}

export async function updatePromoBand(id: string, input: PromoBandUpsertInput) {
  return prisma.promoBand.update({
    where: { id },
    data: {
      slug: input.slug,
      titleAr: input.titleAr,
      titleEn: input.titleEn,
      bodyAr: input.bodyAr,
      bodyEn: input.bodyEn,
      ctaLabelAr: input.ctaLabelAr,
      ctaLabelEn: input.ctaLabelEn,
      href: input.href,
      tone: input.tone,
      imagePath: input.imagePath,
      sortOrder: input.sortOrder,
      status: input.status,
      startsAt: input.startsAt,
      endsAt: input.endsAt,
      audience: input.audience,
      theme: input.theme,
      layout: input.layout,
      eyebrowAr: input.eyebrowAr,
      eyebrowEn: input.eyebrowEn,
      countdown: input.countdown,
    },
  });
}

export async function deletePromoBand(id: string) {
  const row = await prisma.promoBand.findUnique({ where: { id } });
  if (row) await binRecord("promo_band", id, row.titleAr || row.titleEn || row.slug, row);
  return prisma.promoBand.delete({ where: { id } });
}

/** Move a slide one place up or down in the carousel order (renumbers all slides). */
export async function movePromoBand(id: string, dir: -1 | 1) {
  const rows = await prisma.promoBand.findMany({
    orderBy: [{ sortOrder: "asc" }, { updatedAt: "desc" }],
    select: { id: true },
  });
  const i = rows.findIndex((r) => r.id === id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= rows.length) return;
  [rows[i], rows[j]] = [rows[j]!, rows[i]!];
  await prisma.$transaction(rows.map((r, k) => prisma.promoBand.update({ where: { id: r.id }, data: { sortOrder: k } })));
}

export async function setPromoBandStatus(id: string, status: "draft" | "published") {
  return prisma.promoBand.update({ where: { id }, data: { status } });
}
