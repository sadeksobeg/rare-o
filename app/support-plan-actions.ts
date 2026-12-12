"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { writeAdminAudit } from "@/lib/auth/admin-audit";
import { prisma } from "@/lib/db/prisma";
import {
  PLAN_BANNER_TEMPLATES,
  PLAN_SECTIONS,
  PLAN_THEMES,
} from "@/lib/staff/plan-layout";
import { requireSupportSession } from "@/lib/staff/roles";

export type PlanStudioResult = { ok: true; id?: string } | { ok: false; error: string };

async function gate() {
  try {
    return await requireSupportSession();
  } catch {
    return null;
  }
}

function done() {
  revalidatePath("/admin/support-plan");
  revalidatePath("/admin/support-plan/studio");
}

const templateIds = PLAN_BANNER_TEMPLATES.map((t) => t.id) as [string, ...string[]];

const bannerSchema = z.object({
  id: z.string().max(40).optional(),
  enabled: z.boolean(),
  template: z.enum(templateIds),
  eyebrowAr: z.string().max(60),
  eyebrowEn: z.string().max(60),
  titleAr: z.string().max(120),
  titleEn: z.string().max(120),
  bodyAr: z.string().max(400),
  bodyEn: z.string().max(400),
  ctaAr: z.string().max(40),
  ctaEn: z.string().max(40),
  href: z
    .string()
    .max(300)
    .refine((v) => v === "" || (v.startsWith("/") && !v.startsWith("//")), "internal"),
  startsAt: z.string().max(40),
  endsAt: z.string().max(40),
});

function optDate(raw: string): Date | null | "bad" {
  const s = raw.trim();
  if (!s) return null;
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? "bad" : d;
}

/** Create (no id) or update one support-plan banner. */
export async function savePlanBannerAction(formData: FormData): Promise<PlanStudioResult> {
  const session = await gate();
  if (!session) return { ok: false, error: "forbidden" };
  const f = (k: string) => String(formData.get(k) ?? "");
  const parsed = bannerSchema.safeParse({
    id: f("id") || undefined,
    enabled: f("enabled") === "1",
    template: f("template") || "aurora",
    eyebrowAr: f("eyebrowAr").trim(),
    eyebrowEn: f("eyebrowEn").trim(),
    titleAr: f("titleAr").trim(),
    titleEn: f("titleEn").trim(),
    bodyAr: f("bodyAr").trim(),
    bodyEn: f("bodyEn").trim(),
    ctaAr: f("ctaAr").trim(),
    ctaEn: f("ctaEn").trim(),
    href: f("href").trim(),
    startsAt: f("startsAt"),
    endsAt: f("endsAt"),
  });
  if (!parsed.success) return { ok: false, error: "invalid" };
  const d = parsed.data;
  if (!(d.titleAr || d.titleEn || d.bodyAr || d.bodyEn)) return { ok: false, error: "empty" };
  const startsAt = optDate(d.startsAt);
  const endsAt = optDate(d.endsAt);
  if (startsAt === "bad" || endsAt === "bad") return { ok: false, error: "invalid" };
  if (startsAt && endsAt && endsAt.getTime() <= startsAt.getTime()) return { ok: false, error: "range" };
  const data = {
    enabled: d.enabled,
    template: d.template,
    eyebrowAr: d.eyebrowAr,
    eyebrowEn: d.eyebrowEn,
    titleAr: d.titleAr,
    titleEn: d.titleEn,
    bodyAr: d.bodyAr,
    bodyEn: d.bodyEn,
    ctaAr: d.ctaAr,
    ctaEn: d.ctaEn,
    href: d.href,
    startsAt,
    endsAt,
  };
  let id = d.id;
  if (id) {
    const exists = await prisma.supportPlanBanner.findUnique({ where: { id }, select: { id: true } });
    if (!exists) return { ok: false, error: "missing" };
    await prisma.supportPlanBanner.update({ where: { id }, data });
  } else {
    const last = await prisma.supportPlanBanner.aggregate({ _max: { sortOrder: true } });
    const row = await prisma.supportPlanBanner.create({
      data: { ...data, sortOrder: (last._max.sortOrder ?? -1) + 1 },
    });
    id = row.id;
  }
  await writeAdminAudit({
    adminId: session.sub,
    action: d.id ? "staff.plan_banner.update" : "staff.plan_banner.create",
    targetType: "system",
    targetId: id,
    meta: { template: d.template, enabled: d.enabled },
  });
  done();
  return { ok: true, id };
}

/** Show or hide a banner without touching its copy. */
export async function setPlanBannerEnabledAction(id: string, enabled: boolean): Promise<PlanStudioResult> {
  const session = await gate();
  if (!session) return { ok: false, error: "forbidden" };
  const res = await prisma.supportPlanBanner.updateMany({ where: { id }, data: { enabled } });
  if (!res.count) return { ok: false, error: "missing" };
  await writeAdminAudit({
    adminId: session.sub,
    action: enabled ? "staff.plan_banner.show" : "staff.plan_banner.hide",
    targetType: "system",
    targetId: id,
  });
  done();
  return { ok: true, id };
}

/** Save the full banner order (ids top to bottom). */
export async function reorderPlanBannersAction(ids: string[]): Promise<PlanStudioResult> {
  const session = await gate();
  if (!session) return { ok: false, error: "forbidden" };
  if (!Array.isArray(ids) || ids.length > 200 || ids.some((x) => typeof x !== "string" || x.length > 40)) {
    return { ok: false, error: "invalid" };
  }
  const known = await prisma.supportPlanBanner.findMany({ select: { id: true } });
  const set = new Set(known.map((k) => k.id));
  if (ids.length !== set.size || ids.some((x) => !set.has(x))) return { ok: false, error: "stale" };
  await prisma.$transaction(
    ids.map((id, i) => prisma.supportPlanBanner.update({ where: { id }, data: { sortOrder: i } }))
  );
  await writeAdminAudit({
    adminId: session.sub,
    action: "staff.plan_banner.reorder",
    targetType: "system",
    targetId: "support-plan-banners",
    meta: { count: ids.length },
  });
  done();
  return { ok: true };
}

/** Copy a banner as a hidden draft at the end of the list. */
export async function duplicatePlanBannerAction(id: string): Promise<PlanStudioResult> {
  const session = await gate();
  if (!session) return { ok: false, error: "forbidden" };
  const src = await prisma.supportPlanBanner.findUnique({ where: { id } });
  if (!src) return { ok: false, error: "missing" };
  const last = await prisma.supportPlanBanner.aggregate({ _max: { sortOrder: true } });
  const row = await prisma.supportPlanBanner.create({
    data: {
      sortOrder: (last._max.sortOrder ?? -1) + 1,
      enabled: false,
      template: src.template,
      eyebrowAr: src.eyebrowAr,
      eyebrowEn: src.eyebrowEn,
      titleAr: src.titleAr,
      titleEn: src.titleEn,
      bodyAr: src.bodyAr,
      bodyEn: src.bodyEn,
      ctaAr: src.ctaAr,
      ctaEn: src.ctaEn,
      href: src.href,
    },
  });
  await writeAdminAudit({
    adminId: session.sub,
    action: "staff.plan_banner.duplicate",
    targetType: "system",
    targetId: row.id,
    meta: { from: id },
  });
  done();
  return { ok: true, id: row.id };
}

const themeIds = PLAN_THEMES.map((t) => t.id) as [string, ...string[]];
const sectionIds = PLAN_SECTIONS.map((s) => s.id) as [string, ...string[]];
const layoutSchema = z.object({
  theme: z.enum(themeIds),
  sections: z
    .array(z.object({ id: z.enum(sectionIds), visible: z.boolean() }))
    .max(PLAN_SECTIONS.length),
});

/** The owner view's look and section order / visibility. */
export async function savePlanLayoutAction(input: {
  theme: string;
  sections: Array<{ id: string; visible: boolean }>;
}): Promise<PlanStudioResult> {
  const session = await gate();
  if (!session) return { ok: false, error: "forbidden" };
  const parsed = layoutSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid" };
  const ids = parsed.data.sections.map((s) => s.id);
  if (new Set(ids).size !== ids.length) return { ok: false, error: "invalid" };
  const data = { themeKey: parsed.data.theme, sectionsJson: JSON.stringify(parsed.data.sections) };
  await prisma.supportPlanContent.upsert({
    where: { id: "default" },
    create: { id: "default", ...data },
    update: data,
  });
  await writeAdminAudit({
    adminId: session.sub,
    action: "staff.plan_layout.save",
    targetType: "system",
    targetId: "support-plan-content",
    meta: { theme: parsed.data.theme, hidden: parsed.data.sections.filter((s) => !s.visible).map((s) => s.id) },
  });
  done();
  return { ok: true };
}
