/**
 * Phase 2c shipment checks: state machine, trader isolation, public tracking
 * minimal-PII view, token validation, text sanitising. Creates and removes its
 * own fixtures. Run: npm run test:shipping-shipments
 */
import { PrismaClient } from "@prisma/client";
import {
  allowedNextStatuses,
  canTransition,
  cleanText,
  createShipment,
  getPublicTracking,
  isPlausibleToken,
  listAdminShipments,
  listShippableRequests,
  transitionShipment,
  updateShipmentDetails,
} from "../lib/shipping/shipments";
import { listTraderShipments } from "../lib/shipping/trader-shipments";

const prisma = new PrismaClient();
let passed = 0;
let failed = 0;
function check(cond: unknown, msg: string) {
  if (cond) passed += 1;
  else {
    failed += 1;
    console.error(`FAIL: ${msg}`);
  }
}

async function main() {
  // --- pure ---
  check(canTransition("CONFIRMED", "PACKED"), "CONFIRMED→PACKED");
  check(!canTransition("CONFIRMED", "DELIVERED"), "cannot skip to DELIVERED");
  check(allowedNextStatuses("DELIVERED").length === 0, "DELIVERED terminal");
  check(allowedNextStatuses("CANCELLED").length === 0, "CANCELLED terminal");
  check(!canTransition("RETURNED", "IN_TRANSIT"), "RETURNED terminal");
  check(!canTransition("BOGUS", "PACKED"), "unknown status has no transitions");
  check(
    cleanText("<script>alert(1)</script>\u0000ok", 200) ===
      "scriptalert(1)/scriptok",
    "cleanText strips angle brackets and control chars"
  );
  check(cleanText("x".repeat(500), 10).length === 10, "cleanText caps length");
  check(!isPlausibleToken("short"), "short token rejected");
  check(!isPlausibleToken("../../etc/passwd-aaaaaaaaaa"), "path-ish token rejected");
  check(!isPlausibleToken("a'b OR 1=1 --aaaaaaaaaaaa"), "sqli-ish token rejected");
  check(isPlausibleToken("A".repeat(24)), "base64url-ish token accepted");

  // --- DB ---
  const tag = `ship-chk-${Date.now()}`;
  const mkTrader = (n: string) =>
    prisma.traderAccount.create({
      data: {
        email: `${tag}-${n}@example.invalid`,
        passwordHash: "x",
        displayName: `${tag}-${n}`,
      },
    });
  const a = await mkTrader("a");
  const b = await mkTrader("b");
  const wr = await prisma.wholesaleRequest.create({
    data: { reference: `${tag}-W`, traderId: a.id, requestMode: "request_quote" },
  });
  // Deals record shipping on the deal itself; one shipped, one not yet.
  const dealShipped = await prisma.dealProposal.create({
    data: {
      reference: `${tag}-D1`,
      traderId: a.id,
      dealKind: "catalog",
      title: `${tag} shipped deal`,
      status: "payment_confirmed",
      shippedAt: new Date(),
      carrier: "Aramex",
      trackingReference: "DLTRK1",
    },
  });
  const dealOpen = await prisma.dealProposal.create({
    data: {
      reference: `${tag}-D2`,
      traderId: a.id,
      dealKind: "catalog",
      title: `${tag} open deal`,
      status: "payment_confirmed",
    },
  });
  let shipmentId: string | null = null;
  try {
    const bad = await createShipment({
      parent: "wholesale",
      parentId: "does-not-exist",
      actor: "check",
    });
    check(!bad.ok, "unknown parent rejected");
    const badPrice = await createShipment({
      parent: "wholesale",
      parentId: wr.id,
      priceCharged: -5,
      actor: "check",
    });
    check(!badPrice.ok, "negative price rejected");
    const noRecipient = await createShipment({ parent: "wholesale", parentId: wr.id, destCountry: "Germany", actor: "check" });
    check(!noRecipient.ok && noRecipient.error === "RECIPIENT_REQUIRED", "recipient required");
    const noDest = await createShipment({ parent: "wholesale", parentId: wr.id, recipientName: "X", actor: "check" });
    check(!noDest.ok && noDest.error === "DESTINATION_REQUIRED", "destination required");
    const badCur = await createShipment({ parent: "wholesale", parentId: wr.id, recipientName: "X", destCountry: "DE", currency: "dollars", actor: "check" });
    check(!badCur.ok && badCur.error === "INVALID_CURRENCY", "bad currency rejected, not truncated");

    const created = await createShipment({
      parent: "wholesale",
      parentId: wr.id,
      carrierLabel: "<b>DHL</b>",
      destCountry: "Germany",
      recipientName: "Private Person",
      recipientPhone: "+4912345",
      destAddress: "Secret Street 1",
      priceCharged: 130,
      actor: "check",
    });
    check(created.ok, "shipment created");
    if (!created.ok) throw new Error("create failed");
    shipmentId = created.id;


    const row = await prisma.shipment.findUnique({
      where: { id: shipmentId },
      include: { events: true },
    });
    check(row?.carrierLabel === "bDHL/b", "carrier sanitised on write");
    check((row?.publicToken.length ?? 0) >= 20, "public token is long");
    check(row?.events.length === 1, "initial event written");
    const dup = await createShipment({ parent: "wholesale", parentId: wr.id, recipientName: "Again", destCountry: "Germany", actor: "check" });
    check(!dup.ok && dup.error === "SHIPMENT_EXISTS", "second active shipment for the same order refused");
    const eligible = await listShippableRequests();
    check(!eligible.some((e) => e.key === `wholesale:${wr.id}`), "shipped order no longer offered for a new shipment");
    const found = await listAdminShipments("ALL", `${tag}-W`);
    check(found.length === 1 && found[0]!.id === shipmentId && found[0]!.parentKind === "wholesale" && found[0]!.parentHref === `/admin/wholesale/${wr.id}`, "search by order reference finds it, with link and kind");
    check(found[0]!.partyName === a.displayName, "list shows the trader behind the order");
    const noHit = await listAdminShipments("ALL", `${tag}-nothing`);
    check(noHit.length === 0, "search with no match is empty");

    const same = await updateShipmentDetails({ id: shipmentId, recipientName: "Private Person", recipientPhone: "+4912345", destCountry: "Germany", destAddress: "Secret Street 1", carrierLabel: "bDHL/b", actor: "check" });
    check(!same.ok && same.error === "NO_CHANGES", "edit with no change refused");
    const edit = await updateShipmentDetails({ id: shipmentId, recipientName: "Private Person", recipientPhone: "+4912345", destCountry: "Germany", destCity: "Berlin", destAddress: "Secret Street 1", carrierLabel: "bDHL/b", actor: "check" });
    check(edit.ok, "edit details on an open shipment");
    const editEvent = await prisma.shipmentEvent.findFirst({ where: { shipmentId, note: { contains: "المدينة" } } });
    check(!!editEvent, "edit logged on the shipment history");
    const blank = await updateShipmentDetails({ id: shipmentId, recipientName: "", destCountry: "Germany", actor: "check" });
    check(!blank.ok && blank.error === "RECIPIENT_REQUIRED", "edit cannot blank the recipient");


    // trader isolation
    const ownA = await listTraderShipments(a.id);
    const ownB = await listTraderShipments(b.id);
    check(ownA.some((s) => s.id === shipmentId), "owner sees own shipment");
    check(!ownB.some((s) => s.id === shipmentId), "other trader does not see it");
    const ownDeal = ownA.find((s) => s.parentId === dealShipped.id);
    check(
      ownDeal?.parent === "deal" &&
        ownDeal.trackingNumber === "DLTRK1" &&
        ownDeal.carrierLabel === "Aramex" &&
        ownDeal.publicToken === null &&
        ownDeal.priceCharged === null,
      "owner sees own shipped deal with carrier and tracking"
    );
    check(!ownA.some((s) => s.parentId === dealOpen.id), "unshipped deal not listed");
    check(!ownB.some((s) => s.parentId === dealShipped.id), "other trader does not see the deal");

    // transitions
    const skip = await transitionShipment({
      id: shipmentId,
      to: "DELIVERED",
      actor: "check",
    });
    check(!skip.ok, "illegal transition refused");
    for (const to of ["PACKED", "HANDED_OVER", "IN_TRANSIT"]) {
      const r = await transitionShipment({
        id: shipmentId,
        to,
        note: "<i>note</i>",
        trackingNumber: to === "HANDED_OVER" ? "TRK123" : undefined,
        actor: "check",
      });
      check(r.ok, `transition to ${to}`);
    }
    // Cancelled shipment can be replaced; final shipments can't be edited.
    const wr2 = await prisma.wholesaleRequest.create({ data: { reference: `${tag}-W2`, traderId: a.id, requestMode: "request_quote" } });
    try {
      const c1 = await createShipment({ parent: "wholesale", parentId: wr2.id, recipientName: "R", destCountry: "SY", actor: "check" });
      check(c1.ok, "shipment for second order");
      if (c1.ok) {
        await transitionShipment({ id: c1.id, to: "CANCELLED", actor: "check" });
        const closedEdit = await updateShipmentDetails({ id: c1.id, recipientName: "R2", destCountry: "SY", actor: "check" });
        check(!closedEdit.ok && closedEdit.error === "SHIPMENT_CLOSED", "cancelled shipment cannot be edited");
        const c2 = await createShipment({ parent: "wholesale", parentId: wr2.id, recipientName: "R", destCountry: "SY", actor: "check" });
        check(c2.ok, "a cancelled shipment can be replaced");
      }
    } finally {
      const ids = (await prisma.shipment.findMany({ where: { wholesaleRequestId: wr2.id }, select: { id: true } })).map((x) => x.id);
      await prisma.shipmentEvent.deleteMany({ where: { shipmentId: { in: ids } } });
      await prisma.shipment.deleteMany({ where: { id: { in: ids } } });
      await prisma.wholesaleRequest.delete({ where: { id: wr2.id } });
    }

    const notified = await prisma.traderNotification.count({
      where: { traderId: a.id, href: "/trader/shipments" },
    });
    check(notified >= 2, "owner trader got in-app notifications");
    const notifiedB = await prisma.traderNotification.count({
      where: { traderId: b.id },
    });
    check(notifiedB === 0, "other trader got no notifications");

    // public view
    const pub = await getPublicTracking(row!.publicToken);
    check(!!pub, "public tracking resolves by token");
    const json = JSON.stringify(pub);
    for (const secret of [
      "Private Person",
      "+4912345",
      "Secret Street",
      "130",
      a.email,
      "check",
    ]) {
      check(!json.includes(secret), `public view leaks no "${secret}"`);
    }
    check(pub?.trackingNumber === "TRK123", "tracking number shown publicly");
    check(
      (await getPublicTracking("A".repeat(24))) === null,
      "unknown token → null"
    );
    check((await getPublicTracking("../x")) === null, "malformed token → null");

    // Request ⇄ shipment stay in step.
    const wrNow = await prisma.wholesaleRequest.findUniqueOrThrow({ where: { id: wr.id }, select: { carrier: true, trackingReference: true, shippedAt: true } });
    const shipNow = await prisma.shipment.findUniqueOrThrow({ where: { id: shipmentId }, select: { carrierLabel: true, trackingNumber: true } });
    check(wrNow.carrier === shipNow.carrierLabel && wrNow.trackingReference === shipNow.trackingNumber, "wholesale request carries the shipment's carrier and tracking");
    check(!!wrNow.shippedAt, "wholesale request marked shipped once the shipment left");
    const { syncShipmentFromRequest } = await import("../lib/shipping/parent-sync");
    await syncShipmentFromRequest({ parent: "wholesale", parentId: wr.id, carrier: "UPS", actor: "check" });
    const afterReq = await prisma.shipment.findUniqueOrThrow({ where: { id: shipmentId }, select: { carrierLabel: true } });
    check(afterReq.carrierLabel === "UPS", "carrier set on the request reaches its shipment");

    const br = await prisma.brokerageRequest.create({
      data: { reference: `${tag}-B`, traderId: a.id, descriptionAr: "قطعة", status: "SHIPPED", carrier: "Old" },
    });
    try {
      const bs = await createShipment({ parent: "brokerage", parentId: br.id, recipientName: "R", destCountry: "SY", carrierLabel: "Aramex", trackingNumber: "BR-1", actor: "check" });
      check(bs.ok, "shipment for inspection request");
      const b1 = await prisma.brokerageRequest.findUniqueOrThrow({ where: { id: br.id } });
      check(b1.carrier === "Aramex" && b1.trackingRef === "BR-1", "inspection request takes the shipment's carrier and tracking");
      if (bs.ok) {
        for (const to of ["PACKED", "HANDED_OVER", "IN_TRANSIT", "ARRIVED", "DELIVERED"]) await transitionShipment({ id: bs.id, to, actor: "check" });
      }
      const b2 = await prisma.brokerageRequest.findUniqueOrThrow({ where: { id: br.id }, include: { events: true } });
      check(b2.status === "DELIVERED" && !!b2.deliveredAt, "delivered shipment marks the inspection request delivered");
      check(b2.events.some((e) => e.toStatus === "DELIVERED" && e.actor === "system"), "inspection request history records it");
    } finally {
      const ids = (await prisma.shipment.findMany({ where: { brokerageRequestId: br.id }, select: { id: true } })).map((x) => x.id);
      await prisma.shipmentEvent.deleteMany({ where: { shipmentId: { in: ids } } });
      await prisma.shipment.deleteMany({ where: { id: { in: ids } } });
      await prisma.brokerageRequest.delete({ where: { id: br.id } });
    }
  } finally {
    if (shipmentId) await prisma.shipment.delete({ where: { id: shipmentId } });
    await prisma.traderNotification.deleteMany({
      where: { traderId: { in: [a.id, b.id] } },
    });
    await prisma.wholesaleRequest.delete({ where: { id: wr.id } });
    await prisma.dealProposal.deleteMany({ where: { id: { in: [dealShipped.id, dealOpen.id] } } });
    await prisma.traderAccount.deleteMany({ where: { id: { in: [a.id, b.id] } } });
    console.log("cleanup: removed shipment-checks fixtures");
  }

  console.log(`\nShipment checks: ${passed} passed, ${failed} failed`);
  await prisma.$disconnect();
  process.exit(failed ? 1 : 0);
}

main().catch(async (e) => {
  console.error(e);
  await prisma.$disconnect();
  process.exit(1);
});
