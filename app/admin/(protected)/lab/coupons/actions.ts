"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db/prisma";
import { COUPON_CATEGORIES, DROP_RARITIES, isOneOf } from "@/lib/coupons/constants";
import { normalizeCode } from "@/lib/coupons/engine";
import { requireLabSupportAction, signLabToken } from "@/lib/coupons/lab";
import {
  assignPhones,
  checkCampaignInput,
  createCampaign,
  generateCodes,
  revokeAssignment,
  transitionCampaign,
  updateCampaign,
  type CampaignInput,
  type TransitionAction,
} from "@/lib/coupons/service";

export type LabResult = { ok: boolean; message?: string; data?: unknown };

const BASE = "/admin/lab/coupons";

const INPUT_ERRORS: Record<string, string> = {
  NAME: "اكتب اسماً داخلياً للحملة (حرفان على الأقل).",
  VALUE: "قيمة الخصم يجب أن تكون أكبر من صفر.",
  PERCENT: "النسبة لا تتجاوز 90%.",
  DATES: "تاريخ النهاية يجب أن يأتي بعد البداية.",
  LIMIT: "حدود الاستخدام غير صحيحة (لكل رقم من 1 إلى 50).",
  CODE: "الكود من 4 إلى 24 حرفاً لاتينياً أو رقماً، ويمكن أن يحتوي على شرطة.",
  CODE_TAKEN: "هذا الكود مستخدم في حملة أخرى.",
  SCOPE: "اختر فئة أو منتجاً واحداً على الأقل، أو اجعل النطاق كل المنتجات.",
  INVALID_TRANSITION: "لا يمكن تنفيذ هذا الإجراء على الحالة الحالية.",
  NO_CODES: "أضف كوداً واحداً على الأقل قبل الاعتماد.",
  REASON_REQUIRED: "اكتب سبب الرفض.",
  ARCHIVED: "الحملة مؤرشفة ولا تُعدَّل.",
  FORBIDDEN_LAB: "هذه الصفحة لفريق الدعم فقط.",
};

function fail(e: unknown): LabResult {
  const code = e instanceof Error ? e.message : "";
  return { ok: false, message: INPUT_ERRORS[code] ?? "تعذّر الحفظ. حاول مرة أخرى." };
}

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const numOrNull = (fd: FormData, k: string) => {
  const v = str(fd, k).replace(",", ".");
  if (!v) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : NaN;
};
/** datetime-local is read as Damascus time (UTC+3, no DST since 2022). */
const dateOrNull = (fd: FormData, k: string) => {
  const v = str(fd, k);
  if (!v) return null;
  const d = new Date(`${v}:00+03:00`);
  return Number.isNaN(d.getTime()) ? null : d;
};

function readCampaign(fd: FormData): CampaignInput {
  const limit = numOrNull(fd, "usageLimit");
  return {
    name: str(fd, "name"),
    category: isOneOf(COUPON_CATEGORIES, str(fd, "category")) ? str(fd, "category") : "seasonal",
    type: str(fd, "type"),
    value: numOrNull(fd, "value") ?? 0,
    maxDiscount: numOrNull(fd, "maxDiscount"),
    minSubtotal: numOrNull(fd, "minSubtotal"),
    scope: str(fd, "scope") || "all",
    scopeIds: fd.getAll("scopeIds").map(String).filter(Boolean),
    excludeSale: fd.get("excludeSale") === "on",
    eligibility: str(fd, "eligibility"),
    usageLimit: limit == null ? null : Math.trunc(limit),
    perPhoneLimit: Math.trunc(numOrNull(fd, "perPhoneLimit") ?? 1),
    startsAt: dateOrNull(fd, "startsAt"),
    endsAt: dateOrNull(fd, "endsAt"),
    template: str(fd, "template"),
    theme: str(fd, "theme"),
    headlineAr: str(fd, "headlineAr"),
    headlineEn: str(fd, "headlineEn"),
    sublineAr: str(fd, "sublineAr"),
    sublineEn: str(fd, "sublineEn"),
    internalNote: str(fd, "internalNote"),
    listed: fd.get("listed") === "on",
    code: normalizeCode(str(fd, "code")),
  };
}

export async function saveCampaignAction(_prev: LabResult, fd: FormData): Promise<LabResult> {
  let createdId = "";
  try {
    const s = await requireLabSupportAction();
    const input = readCampaign(fd);
    if ([input.value, input.maxDiscount, input.minSubtotal, input.usageLimit].some((v) => typeof v === "number" && Number.isNaN(v))) {
      return { ok: false, message: INPUT_ERRORS.VALUE };
    }
    const id = str(fd, "id");
    const bad = checkCampaignInput({ ...input, code: id ? "" : input.code });
    if (bad) return { ok: false, message: INPUT_ERRORS[bad] };
    if (id) {
      await updateCampaign(id, input, s.sub);
      revalidatePath(`${BASE}/${id}`);
      return { ok: true, message: "حُفظت التعديلات." };
    }
    const c = await createCampaign(input, s.sub);
    createdId = c.id;
  } catch (e) {
    return fail(e);
  }
  redirect(`${BASE}/${createdId}`);
}

export async function transitionAction(_prev: LabResult, fd: FormData): Promise<LabResult> {
  try {
    const s = await requireLabSupportAction();
    const id = str(fd, "id");
    const action = str(fd, "action") as TransitionAction;
    if (!["submit", "approve", "reject", "pause", "resume", "archive"].includes(action)) return { ok: false };
    await transitionCampaign(id, action, s.sub, str(fd, "note"));
    revalidatePath(`${BASE}/${id}`);
    revalidatePath(BASE);
    return { ok: true, message: "تم." };
  } catch (e) {
    return fail(e);
  }
}

export async function generateCodesAction(_prev: LabResult, fd: FormData): Promise<LabResult> {
  try {
    const s = await requireLabSupportAction();
    const id = str(fd, "id");
    const count = Math.trunc(numOrNull(fd, "count") ?? 0);
    if (!(count >= 1 && count <= 500)) return { ok: false, message: "العدد من 1 إلى 500." };
    const prefix = normalizeCode(str(fd, "prefix")).replace(/-/g, "").slice(0, 8);
    const maxUses = numOrNull(fd, "maxUses");
    const codes = await generateCodes({ campaignId: id, count, prefix, maxUses: maxUses ? Math.trunc(maxUses) : 1, actorId: s.sub });
    revalidatePath(`${BASE}/${id}`);
    return { ok: true, message: `أُنشئ ${codes.length} كوداً.`, data: codes };
  } catch (e) {
    return fail(e);
  }
}

export async function addCodeAction(_prev: LabResult, fd: FormData): Promise<LabResult> {
  try {
    await requireLabSupportAction();
    const id = str(fd, "id");
    const code = normalizeCode(str(fd, "code"));
    if (!/^[A-Z0-9][A-Z0-9-]{2,22}[A-Z0-9]$/.test(code)) return { ok: false, message: INPUT_ERRORS.CODE };
    if (await prisma.couponCode.findUnique({ where: { code } })) return { ok: false, message: INPUT_ERRORS.CODE_TAKEN };
    const top = await prisma.couponCode.aggregate({ _max: { serial: true } });
    await prisma.couponCode.create({ data: { campaignId: id, code, serial: (top._max.serial ?? 100) + 1 } });
    revalidatePath(`${BASE}/${id}`);
    return { ok: true, message: "أُضيف الكود." };
  } catch (e) {
    return fail(e);
  }
}

export async function assignPhonesAction(_prev: LabResult, fd: FormData): Promise<LabResult> {
  try {
    const s = await requireLabSupportAction();
    const id = str(fd, "id");
    const text = str(fd, "phones");
    if (!text) return { ok: false, message: "الصق رقماً واحداً على الأقل." };
    const mode = str(fd, "mode") === "unique" ? "unique" : "list";
    const r = await assignPhones({
      campaignId: id,
      text,
      mode,
      prefix: normalizeCode(str(fd, "prefix")).replace(/-/g, "").slice(0, 8) || "RO",
      note: str(fd, "note"),
      actorId: s.sub,
    });
    revalidatePath(`${BASE}/${id}`);
    const parts = [`أُضيف ${r.added} رقماً`];
    if (r.alreadyThere) parts.push(`${r.alreadyThere} موجود مسبقاً`);
    if (r.duplicates) parts.push(`${r.duplicates} مكرر في القائمة`);
    if (r.rejected.length) parts.push(`${r.rejected.length} غير صالح: ${r.rejected.slice(0, 5).join("، ")}`);
    return { ok: r.added > 0 || r.alreadyThere > 0, message: parts.join(" · "), data: r };
  } catch (e) {
    return fail(e);
  }
}

export async function revokeAssignmentAction(fd: FormData): Promise<void> {
  const s = await requireLabSupportAction();
  await revokeAssignment(str(fd, "assignmentId"), s.sub);
  revalidatePath(`${BASE}/${str(fd, "id")}`);
}

/** A 7-day pass that opens the hidden storefront pages for whoever holds it. */
export async function createPreviewLinkAction(): Promise<LabResult> {
  try {
    const s = await requireLabSupportAction();
    return { ok: true, data: `/lab/enter?t=${encodeURIComponent(signLabToken(s.sub))}` };
  } catch (e) {
    return fail(e);
  }
}

// ───────────────────────────── drops ─────────────────────────────

export async function setDropStatusAction(fd: FormData): Promise<void> {
  await requireLabSupportAction();
  const status = str(fd, "status");
  if (!["draft", "live", "archived"].includes(status)) return;
  await prisma.dropCampaign.update({ where: { id: str(fd, "dropId") }, data: { status } });
  revalidatePath(`${BASE}/drops`);
}

export async function saveDropAction(_prev: LabResult, fd: FormData): Promise<LabResult> {
  try {
    await requireLabSupportAction();
    const startsAt = dateOrNull(fd, "startsAt");
    const endsAt = dateOrNull(fd, "endsAt");
    const slug = str(fd, "slug").toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 40);
    if (!slug || !str(fd, "titleAr") || !startsAt || !endsAt || endsAt <= startsAt) {
      return { ok: false, message: "أكمل المعرّف والعنوان وتاريخين صحيحين." };
    }
    const data = {
      titleAr: str(fd, "titleAr"),
      titleEn: str(fd, "titleEn") || str(fd, "titleAr"),
      storyAr: str(fd, "storyAr"),
      storyEn: str(fd, "storyEn"),
      startsAt,
      endsAt,
    };
    const id = str(fd, "dropId");
    if (id) await prisma.dropCampaign.update({ where: { id }, data });
    else {
      if (await prisma.dropCampaign.findUnique({ where: { slug } })) return { ok: false, message: "المعرّف مستخدم." };
      await prisma.dropCampaign.create({ data: { ...data, slug } });
    }
    revalidatePath(`${BASE}/drops`);
    return { ok: true, message: "حُفظ الدروب." };
  } catch (e) {
    return fail(e);
  }
}

export async function addPrizeAction(_prev: LabResult, fd: FormData): Promise<LabResult> {
  try {
    await requireLabSupportAction();
    const rarity = str(fd, "rarity");
    const weight = Math.trunc(numOrNull(fd, "weight") ?? 0);
    const stock = Math.trunc(numOrNull(fd, "stock") ?? 0);
    if (!isOneOf(DROP_RARITIES, rarity) || weight < 1 || stock < 1 || !str(fd, "campaignId") || !str(fd, "labelAr")) {
      return { ok: false, message: "اختر الكوبون والندرة، واكتب الاسم، ووزناً وكمية أكبر من صفر." };
    }
    await prisma.dropPrize.create({
      data: {
        dropId: str(fd, "dropId"),
        campaignId: str(fd, "campaignId"),
        rarity,
        labelAr: str(fd, "labelAr"),
        labelEn: str(fd, "labelEn") || str(fd, "labelAr"),
        weight,
        stock,
        sortOrder: DROP_RARITIES.indexOf(rarity),
      },
    });
    revalidatePath(`${BASE}/drops`);
    return { ok: true, message: "أُضيفت الجائزة." };
  } catch (e) {
    return fail(e);
  }
}

export async function updatePrizeAction(fd: FormData): Promise<void> {
  await requireLabSupportAction();
  const id = str(fd, "prizeId");
  const prize = await prisma.dropPrize.findUniqueOrThrow({ where: { id } });
  const weight = Math.max(0, Math.trunc(numOrNull(fd, "weight") ?? prize.weight));
  const stock = Math.max(prize.claimed, Math.trunc(numOrNull(fd, "stock") ?? prize.stock));
  await prisma.dropPrize.update({ where: { id }, data: { weight, stock } });
  revalidatePath(`${BASE}/drops`);
}

/**
 * The New Year season in one click: four prize coupons (approved in the lab)
 * and the four drops of the study, all still hidden. Safe to press twice.
 */
export async function seedNewYearAction(): Promise<LabResult> {
  try {
    const s = await requireLabSupportAction();
    const ends = new Date("2027-01-15T23:59:00+03:00");
    const prizes = [
      { key: "common", name: "خزائن 2027 · عادي", type: "percent", value: 10, headlineAr: "ريشة الليلة", headlineEn: "Tonight's pick", template: "band", theme: "ivory" },
      { key: "rare", name: "خزائن 2027 · نادر", type: "free_shipping", value: 0, headlineAr: "شحن على حسابنا", headlineEn: "Shipping is on us", template: "ticket", theme: "plum" },
      { key: "epic", name: "خزائن 2027 · ملحمي", type: "percent", value: 20, headlineAr: "شمسية العام", headlineEn: "The year's rosette", template: "mihrab", theme: "plum" },
      { key: "legendary", name: "خزائن 2027 · أسطوري", type: "fixed", value: 100, headlineAr: "سلطنة 2027", headlineEn: "Saltana 2027", template: "seal", theme: "night" },
    ] as const;
    const campaignFor: Record<string, string> = {};
    for (const p of prizes) {
      const existing = await prisma.couponCampaign.findFirst({ where: { name: p.name, status: { not: "archived" } } });
      if (existing) {
        campaignFor[p.key] = existing.id;
        continue;
      }
      const c = await createCampaign(
        {
          name: p.name,
          category: "drop",
          type: p.type,
          value: p.value,
          maxDiscount: p.type === "percent" ? 150 : null,
          minSubtotal: p.key === "legendary" ? 400 : null,
          scope: "all",
          scopeIds: [],
          excludeSale: true,
          eligibility: "assigned",
          usageLimit: null,
          perPhoneLimit: 1,
          startsAt: null,
          endsAt: ends,
          template: p.template,
          theme: p.theme,
          headlineAr: p.headlineAr,
          headlineEn: p.headlineEn,
          sublineAr: "من خزائن رأس السنة 2027",
          sublineEn: "From the 2027 New Year oud cases",
          internalNote: "جوائز الصناديق — تُنشأ لها أكواد شخصية عند فتح كل صندوق.",
          listed: false,
          code: "",
        },
        s.sub
      );
      await prisma.couponCampaign.update({ where: { id: c.id }, data: { status: "active", approvedById: s.sub, approvedAt: new Date() } });
      await prisma.couponEvent.create({ data: { campaignId: c.id, type: "approved", actorAdminId: s.sub, note: "اعتماد مختبر (قبل الإطلاق)" } });
      campaignFor[p.key] = c.id;
    }

    if (!(await prisma.couponCode.findUnique({ where: { code: "NEWYEAR27" } }))) {
      const ny = await createCampaign(
        {
          name: "رأس السنة 2027 · NEWYEAR27",
          category: "newyear",
          type: "percent",
          value: 15,
          maxDiscount: 120,
          minSubtotal: 150,
          scope: "all",
          scopeIds: [],
          excludeSale: true,
          eligibility: "everyone",
          usageLimit: 300,
          perPhoneLimit: 1,
          startsAt: new Date("2026-12-24T00:00:00+03:00"),
          endsAt: new Date("2027-01-07T23:59:00+03:00"),
          template: "ticket",
          theme: "night",
          headlineAr: "عامٌ جديد على وترٍ نادر",
          headlineEn: "A new year, on a rare string",
          sublineAr: "على كل القطع غير المخفّضة",
          sublineEn: "On every piece not already on sale",
          internalNote: "الكوبون العام لصفحة رأس السنة.",
          listed: true,
          code: "NEWYEAR27",
        },
        s.sub
      );
      // Approved inside the lab so the page and the request form can be tried end to end.
      await prisma.couponCampaign.update({ where: { id: ny.id }, data: { status: "active", approvedById: s.sub, approvedAt: new Date() } });
      await prisma.couponEvent.create({ data: { campaignId: ny.id, type: "approved", actorAdminId: s.sub, note: "اعتماد مختبر (قبل الإطلاق)" } });
    }

    const drops = [
      { slug: "christmas-eve", titleAr: "ليلة الميلاد", titleEn: "Christmas Eve", storyAr: "أول الخزائن تُفتح مع أضواء الميلاد.", storyEn: "The first chests open with the Christmas lights.", startsAt: "2026-12-24T18:00:00+03:00", endsAt: "2026-12-26T23:59:00+03:00", stock: [120, 40, 12, 2] },
      { slug: "farewell-2026", titleAr: "وداع 2026", titleEn: "Farewell 2026", storyAr: "آخر مساء في السنة، خزائن لمن يودّعها معنا.", storyEn: "The year's last evening, chests for those who say goodbye with us.", startsAt: "2026-12-31T18:00:00+03:00", endsAt: "2026-12-31T23:59:00+03:00", stock: [150, 50, 15, 3] },
      { slug: "midnight-2027", titleAr: "منتصف الليل", titleEn: "Midnight", storyAr: "عند الثانية عشرة تماماً بتوقيت دمشق تُفتح الخزنة الكبرى.", storyEn: "At twelve sharp, Damascus time, the grand chest opens.", startsAt: "2027-01-01T00:00:00+03:00", endsAt: "2027-01-01T02:00:00+03:00", stock: [200, 80, 25, 5] },
      { slug: "first-days-2027", titleAr: "أيام 2027 الأولى", titleEn: "First days of 2027", storyAr: "خمسة أيام من الخزائن مع بداية العام.", storyEn: "Five days of chests as the year begins.", startsAt: "2027-01-01T02:00:00+03:00", endsAt: "2027-01-05T23:59:00+03:00", stock: [300, 90, 20, 2] },
    ];
    const weights = [70, 20, 8, 2];
    const labels = [
      ["خصم 10%", "10% off"],
      ["شحن مجاني", "Free shipping"],
      ["خصم 20%", "20% off"],
      ["100$ هدية", "$100 gift"],
    ];
    for (const [i, d] of drops.entries()) {
      if (await prisma.dropCampaign.findUnique({ where: { slug: d.slug } })) continue;
      await prisma.dropCampaign.create({
        data: {
          slug: d.slug,
          titleAr: d.titleAr,
          titleEn: d.titleEn,
          storyAr: d.storyAr,
          storyEn: d.storyEn,
          startsAt: new Date(d.startsAt),
          endsAt: new Date(d.endsAt),
          status: "live",
          sortOrder: i,
          prizes: {
            create: prizes.map((p, j) => ({
              campaignId: campaignFor[p.key],
              rarity: p.key,
              labelAr: labels[j][0],
              labelEn: labels[j][1],
              weight: weights[j],
              stock: d.stock[j],
              sortOrder: j,
            })),
          },
        },
      });
    }
    revalidatePath(BASE);
    revalidatePath(`${BASE}/drops`);
    return { ok: true, message: "جُهّز موسم رأس السنة: NEWYEAR27 وأربعة دروبات وجوائزها — كلها داخل المختبر." };
  } catch (e) {
    return fail(e);
  }
}

/** Lab rehearsal: open a drop now for one hour so the chests can be tried. */
export async function rehearseDropAction(fd: FormData): Promise<void> {
  await requireLabSupportAction();
  const id = str(fd, "dropId");
  const now = Date.now();
  await prisma.dropCampaign.update({
    where: { id },
    data: { status: "live", startsAt: new Date(now - 60_000), endsAt: new Date(now + 3_600_000) },
  });
  revalidatePath(`${BASE}/drops`);
}
