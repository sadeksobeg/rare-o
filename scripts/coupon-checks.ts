/**
 * Coupon checks: phone keys, every engine rule, atomic reservation (two buyers,
 * one last use), release/confirm, phone assignment, and the New Year chests.
 * Run: npm run test:coupons
 */
import { randomInt } from "node:crypto";
import { PrismaClient } from "@prisma/client";
import { allocate, evaluate, normalizeCode, randomCode, type EngineCampaign, type EngineCode, type EngineContext } from "../lib/coupons/engine";
import { parsePhoneList, phoneKey } from "../lib/coupons/phone";
import { refusalMessage } from "../lib/coupons/copy";

const prisma = new PrismaClient();
let passed = 0;
let failed = 0;
function check(cond: boolean, msg: string) {
  if (cond) {
    passed += 1;
    console.log(`PASS: ${msg}`);
  } else {
    failed += 1;
    console.log(`FAIL: ${msg}`);
  }
}

const now = new Date("2026-12-28T12:00:00Z");
const base: EngineCampaign = {
  id: "c",
  type: "percent",
  value: 20,
  maxDiscount: null,
  currency: "USD",
  minSubtotal: null,
  scope: "all",
  scopeIds: [],
  excludeSale: true,
  eligibility: "everyone",
  usageLimit: null,
  perPhoneLimit: 1,
  usedCount: 0,
  startsAt: null,
  endsAt: null,
  status: "active",
};
const code: EngineCode = { id: "k", code: "NEWYEAR27", phoneKey: null, maxUses: null, usedCount: 0, revokedAt: null };
const ctx = (over: Partial<EngineContext> = {}): EngineContext => ({
  now,
  phoneKey: "933123456",
  phoneAssigned: false,
  phoneUses: 0,
  lines: [
    { productId: "oud", categoryId: "ouds", unitPrice: 300, quantity: 1, onSale: false },
    { productId: "case", categoryId: "acc", unitPrice: 50, quantity: 2, onSale: false },
  ],
  currency: "USD",
  shippingCost: 25,
  ...over,
});

function engineChecks() {
  check(phoneKey("+963 933 123 456") === "933123456" && phoneKey("0933123456") === "933123456" && phoneKey("00963933123456") === "933123456", "every way of writing a number gives one key");
  check(phoneKey("12345") === null, "a short number is refused");
  const list = parsePhoneList("+963933123456\n0933123456, 0944000111؛abc\n0955-111-222");
  check(list.valid.length === 3 && list.duplicates.length === 1 && list.rejected.length === 1, "a pasted list is cleaned, de-duplicated and the bad lines reported");
  check(normalizeCode(" new year٢٧ ") === "NEWYEAR27", "typed code is folded to upper case with Arabic digits");
  check(/^RO27-[A-Z2-9]{4}-[A-Z2-9]{4}$/.test(randomCode("ro27", randomInt)), "generated codes avoid look-alike characters");

  const ok = evaluate(base, code, ctx());
  check(ok.ok && ok.discount === 80, "20% of 400 is 80");
  check(ok.ok && ok.allocation.reduce((s, a) => s + a.amount, 0) === 80, "the discount is spread over the lines to the cent");
  const capped = evaluate({ ...base, maxDiscount: 60 }, code, ctx());
  check(capped.ok && capped.discount === 60, "the cap holds a percent coupon at 60");
  const fixed = evaluate({ ...base, type: "fixed", value: 25 }, code, ctx());
  check(fixed.ok && fixed.discount === 25, "a fixed coupon takes its amount");
  const ship = evaluate({ ...base, type: "free_shipping", value: 0 }, code, ctx());
  check(ship.ok && ship.freeShipping && ship.discount === 25, "free shipping takes the chosen shipping cost");
  const scoped = evaluate({ ...base, scope: "categories", scopeIds: ["ouds"] }, code, ctx());
  check(scoped.ok && scoped.discount === 60 && scoped.eligibleSubtotal === 300, "a category coupon only counts its pieces");
  const r = (c: EngineCampaign, k: EngineCode, x: EngineContext) => {
    const res = evaluate(c, k, x);
    return res.ok ? "OK" : res.code;
  };
  check(r(base, { ...code, revokedAt: now }, ctx()) === "NOT_FOUND", "a withdrawn code is unknown");
  check(r({ ...base, status: "paused" }, code, ctx()) === "NOT_ACTIVE", "a paused campaign is refused");
  check(r({ ...base, startsAt: new Date("2027-01-01") }, code, ctx()) === "NOT_STARTED", "before the start date: not started");
  check(r({ ...base, endsAt: new Date("2026-12-01") }, code, ctx()) === "EXPIRED", "after the end date: expired");
  check(r({ ...base, usageLimit: 3, usedCount: 3 }, code, ctx()) === "EXHAUSTED", "a used-up campaign is refused");
  check(r(base, { ...code, maxUses: 1, usedCount: 1 }, ctx()) === "CODE_USED", "a one-use code used once is refused");
  check(r(base, { ...code, phoneKey: "944000111" }, ctx()) === "OTHER_PHONE", "a code locked to another phone is refused");
  check(r(base, { ...code, phoneKey: "933123456" }, ctx()) === "OK", "a code locked to this phone works");
  check(r({ ...base, eligibility: "assigned" }, code, ctx()) === "OTHER_PHONE", "a listed campaign refuses an unlisted phone");
  check(r({ ...base, eligibility: "assigned" }, code, ctx({ phoneAssigned: true })) === "OK", "a listed campaign accepts a listed phone");
  check(r({ ...base, eligibility: "assigned" }, code, ctx({ phoneKey: null })) === "PHONE_REQUIRED", "a listed campaign asks for the phone first");
  check(r(base, code, ctx({ phoneUses: 1 })) === "PHONE_LIMIT", "the same phone cannot use it twice");
  check(r({ ...base, scope: "products", scopeIds: ["x"] }, code, ctx()) === "NO_ELIGIBLE", "a cart without covered pieces is refused");
  const sale = ctx({ lines: [{ productId: "oud", categoryId: "ouds", unitPrice: 300, quantity: 1, onSale: true }] });
  check(r(base, code, sale) === "ONLY_SALE", "a sale-only cart is refused when sale pieces are excluded");
  check(r({ ...base, excludeSale: false }, code, sale) === "OK", "sale pieces count when the campaign allows them");
  const min = evaluate({ ...base, minSubtotal: 500 }, code, ctx());
  check(!min.ok && min.code === "MIN_SUBTOTAL" && min.detail?.missing === 100, "below the minimum reports how much is missing");
  check(r(base, code, ctx({ currency: "EUR" })) === "CURRENCY", "another currency is refused");
  check(refusalMessage("MIN_SUBTOTAL", "ar", { missing: 100, currency: "USD" }).includes("100"), "the Arabic message names the missing amount");
  check(allocate([{ productId: "a", total: 1 }, { productId: "b", total: 1 }, { productId: "c", total: 1 }], 10).reduce((s, a) => s + a.amount, 0) === 10, "thirds of 10 still add up to 10");
}

async function dbChecks() {
  const svc = await import("../lib/coupons/service");
  const drops = await import("../lib/coupons/drops");
  const cat = await prisma.category.findFirst();
  const admin = await prisma.adminUser.findFirst();
  if (!cat || !admin) throw new Error("needs a category and an admin");
  const stamp = Date.now().toString(36).toUpperCase();
  const product = await prisma.product.create({
    data: { slug: `coupon-check-${stamp}`, nameAr: "قطعة اختبار الكوبون", nameEn: "Coupon check piece", categoryId: cat.id, status: "published", availability: "available", retailPrice: 200, currency: "USD" },
  });
  const campaignIds: string[] = [];
  const dropIds: string[] = [];
  const requestIds: string[] = [];
  try {
    const input = {
      name: "Coupon check",
      category: "newyear",
      type: "percent",
      value: 10,
      maxDiscount: null,
      minSubtotal: null,
      scope: "all",
      scopeIds: [],
      excludeSale: true,
      eligibility: "everyone",
      usageLimit: 1,
      perPhoneLimit: 1,
      startsAt: null,
      endsAt: null,
      template: "ticket",
      theme: "night",
      headlineAr: "",
      headlineEn: "",
      sublineAr: "",
      sublineEn: "",
      internalNote: "",
      listed: false,
      code: `CHK${stamp}`,
    };
    const c = await svc.createCampaign(input, admin.id);
    campaignIds.push(c.id);
    const lines = [{ productId: product.id, quantity: 1 }];
    const draft = await svc.quoteCoupon({ code: input.code, phone: "0933000001", lines });
    check(!draft.ok && draft.code === "NOT_ACTIVE", "a draft campaign is not usable");
    await svc.transitionCampaign(c.id, "approve", admin.id);
    const q = await svc.quoteCoupon({ code: input.code.toLowerCase(), phone: "0933000001", lines });
    check(q.ok && q.discount === 20, "approved: 10% of 200 is quoted as 20");

    const [a, b] = await Promise.all([
      svc.reserveCoupon({ code: input.code, phone: "0933000001", lines, shippingCost: null }),
      svc.reserveCoupon({ code: input.code, phone: "0944000002", lines, shippingCost: null }),
    ]);
    const winners = [a, b].filter((x) => x.ok);
    check(winners.length === 1, "two customers racing for the last use: exactly one wins");
    const loser = [a, b].find((x) => !x.ok);
    check(!!loser && !loser.ok && loser.result.code === "EXHAUSTED", "the other is told the coupon ran out");
    const win = winners[0];
    if (win && win.ok) {
      check(await svc.releaseRedemption({ id: win.reservation.redemptionId }, "test"), "a held use can be released");
      check(!(await svc.releaseRedemption({ id: win.reservation.redemptionId })), "releasing twice gives nothing back the second time");
      const after = await prisma.couponCampaign.findUniqueOrThrow({ where: { id: c.id } });
      check(after.usedCount === 0, "after release the campaign has its use back");
    }

    const listed = await svc.createCampaign({ ...input, name: "Listed", code: `VIP${stamp}`, eligibility: "assigned", usageLimit: null }, admin.id);
    campaignIds.push(listed.id);
    await svc.transitionCampaign(listed.id, "approve", admin.id);
    const res = await svc.assignPhones({ campaignId: listed.id, text: "+963 955 111 222\n0955111222\nbad", mode: "unique", prefix: "GIFT", note: "", actorId: admin.id });
    check(res.added === 1 && res.duplicates === 1 && res.rejected.length === 1, "assigning a pasted list adds one number, skips its duplicate and reports the bad line");
    const own = await prisma.couponCode.findFirstOrThrow({ where: { campaignId: listed.id, phoneKey: "955111222" } });
    check((await svc.quoteCoupon({ code: own.code, phone: "0955111222", lines })).ok, "the personal code works for its own number");
    const stolen = await svc.quoteCoupon({ code: own.code, phone: "0933000009", lines });
    check(!stolen.ok && stolen.code === "OTHER_PHONE", "the personal code refuses any other number");
    const shared = await svc.quoteCoupon({ code: `VIP${stamp}`, phone: "0933000009", lines });
    check(!shared.ok && shared.code === "OTHER_PHONE", "the shared code of a listed campaign refuses an unlisted number");
    const wallet = await svc.walletForPhone("955111222");
    check(wallet.some((w) => w.code === own.code), "the wallet of the number shows its coupon");

    const prizeCampaign = await svc.createCampaign({ ...input, name: "Prize", code: "", usageLimit: null, perPhoneLimit: 4 }, admin.id);
    campaignIds.push(prizeCampaign.id);
    await prisma.couponCode.create({ data: { campaignId: prizeCampaign.id, code: `PRZ${stamp}` } });
    await svc.transitionCampaign(prizeCampaign.id, "approve", admin.id);
    const drop = await prisma.dropCampaign.create({
      data: {
        slug: `chk-${stamp.toLowerCase()}`,
        titleAr: "اختبار",
        titleEn: "Check",
        startsAt: new Date(Date.now() - 60_000),
        endsAt: new Date(Date.now() + 3_600_000),
        status: "live",
        prizes: { create: [{ campaignId: prizeCampaign.id, rarity: "rare", labelAr: "نادر", labelEn: "Rare", weight: 1, stock: 2 }] },
      },
    });
    dropIds.push(drop.id);
    const [o1, o2] = await Promise.all([
      drops.claimChest({ dropSlug: drop.slug, phoneKey: "966000001", ipHash: "t" }),
      drops.claimChest({ dropSlug: drop.slug, phoneKey: "966000001", ipHash: "t" }),
    ]);
    const firsts = [o1, o2].filter((o) => o.ok && !o.again);
    check(firsts.length === 1, "two taps from one phone open one chest");
    check(o1.ok && o2.ok && o1.code === o2.code, "the second tap shows the same prize");
    await drops.claimChest({ dropSlug: drop.slug, phoneKey: "966000002", ipHash: "t" });
    const third = await drops.claimChest({ dropSlug: drop.slug, phoneKey: "966000003", ipHash: "t" });
    check(!third.ok && third.reason === "SOLD_OUT", "when the prizes run out the chest says so");
    if (o1.ok) {
      const q2 = await svc.quoteCoupon({ code: o1.code, phone: "+966000001", lines });
      check(q2.ok, "a chest prize is usable by the number that opened it");
    }
    check(drops.pickPrize([{ weight: 1, stock: 1, claimed: 1 }, { weight: 5, stock: 3, claimed: 0 }], () => 0)?.weight === 5, "a prize with no stock left is never drawn");

    // Full request path: the coupon rides the retail request and comes back on cancel.
    const retail = await import("../lib/retail-request/service");
    const full = await svc.createCampaign({ ...input, name: "Request path", code: `REQ${stamp}`, usageLimit: 5, perPhoneLimit: 1 }, admin.id);
    campaignIds.push(full.id);
    await svc.transitionCampaign(full.id, "approve", admin.id);
    const { request } = await retail.createRetailRequestFromCart({
      locale: "ar",
      customerName: "عميل اختبار الكوبون",
      customerPhone: "+963 977 000 123",
      customerNotes: "",
      destinationCountry: "سوريا",
      lines: [{ productId: product.id, quantity: 2 }],
      status: "ready_for_handoff",
      couponCode: `req${stamp}`,
    });
    requestIds.push(request.id);
    check(Number(request.discountAmount) === 40 && request.couponCode === `REQ${stamp}`, "the request stores the coupon and 10% of 400");
    check((request.handoffMessageText ?? "").includes("الإجمالي بعد الخصم: 360"), "the WhatsApp message shows the total after the discount");
    const heldRow = await prisma.couponRedemption.findFirst({ where: { retailRequestId: request.id } });
    check(heldRow?.status === "held", "the use is held while the request is open");
    let refused = "";
    try {
      await retail.createRetailRequestFromCart({
        locale: "ar",
        customerName: "عميل اختبار الكوبون",
        customerPhone: "0977000123",
        customerNotes: "",
        destinationCountry: "سوريا",
        lines: [{ productId: product.id, quantity: 1 }],
        status: "ready_for_handoff",
        couponCode: `REQ${stamp}`,
      });
    } catch (e) {
      refused = (e as Error).message;
    }
    check(refused === "COUPON_PHONE_LIMIT", "the same phone cannot use it on a second request");
    await retail.transitionRetailRequestStatus({ requestId: request.id, toStatus: "cancelled", actorAdminId: admin.id });
    const after = await prisma.couponRedemption.findFirst({ where: { retailRequestId: request.id } });
    const camp = await prisma.couponCampaign.findUniqueOrThrow({ where: { id: full.id } });
    check(after?.status === "released" && camp.usedCount === 0, "cancelling the request gives the coupon back");
  } finally {
    await prisma.retailRequest.deleteMany({ where: { id: { in: requestIds } } });
    await prisma.customer.deleteMany({ where: { phone: { contains: "977000123" } } });
    await prisma.dropCampaign.deleteMany({ where: { id: { in: dropIds } } });
    await prisma.couponCampaign.deleteMany({ where: { id: { in: campaignIds } } });
    await prisma.product.delete({ where: { id: product.id } });
    console.log("cleanup: removed coupon fixtures");
  }
}

async function main() {
  engineChecks();
  await dbChecks();
  console.log(`\nCoupon checks: ${passed} passed, ${failed} failed`);
  await prisma.$disconnect();
  process.exit(failed ? 1 : 0);
}
main().catch(async (e) => {
  console.error(e);
  await prisma.$disconnect();
  process.exit(1);
});
