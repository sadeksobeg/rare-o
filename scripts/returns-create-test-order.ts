/**
 * Create a synthetic TEST retail order + shipment for returns E2E.
 * Never uses real customer data. Schema fields match prisma RetailRequest + Shipment.
 *
 *   npx tsx scripts/returns-create-test-order.ts
 *   npx tsx scripts/returns-create-test-order.ts --undelivered
 *   npx tsx scripts/returns-create-test-order.ts --list
 *   npx tsx scripts/returns-create-test-order.ts --cleanup --ref=RO-TEST-...
 *
 * See docs/ops/RETURNS-SYNTHETIC-TEST-RUNBOOK-AR.md
 */
import { randomBytes } from "node:crypto";
import { prisma } from "../lib/db/prisma";

const TEST_NAME = "TEST Returns Customer";
const TEST_PHONE = "963900000099";
const TEST_REF_PREFIX = "RO-TEST-";

function arg(name: string): string | null {
  const hit = process.argv.find((a) => a.startsWith(`--${name}=`));
  return hit ? hit.slice(name.length + 3) : null;
}
function has(flag: string): boolean {
  return process.argv.includes(`--${flag}`);
}

async function listTestRows() {
  const retail = await prisma.retailRequest.findMany({
    where: {
      OR: [
        { reference: { startsWith: TEST_REF_PREFIX } },
        { customerPhone: TEST_PHONE },
      ],
    },
    select: {
      id: true,
      reference: true,
      status: true,
      customerPhone: true,
      createdAt: true,
      _count: { select: { returnRequests: true, shipments: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  const orphanReturns = await prisma.returnRequest.findMany({
    where: {
      OR: [
        { orderReference: { startsWith: TEST_REF_PREFIX } },
        { customerPhone: TEST_PHONE },
      ],
    },
    select: {
      id: true,
      reference: true,
      orderReference: true,
      status: true,
      retailRequestId: true,
      createdAt: true,
    },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  console.log(
    JSON.stringify(
      {
        ok: true,
        note: "TEST rows are NOT auto-excluded from admin reports — always --cleanup",
        retail,
        returnRequests: orphanReturns,
      },
      null,
      2
    )
  );
}

async function cleanup(ref: string) {
  if (!ref.startsWith(TEST_REF_PREFIX)) {
    throw new Error(`Refuse cleanup: ref must start with ${TEST_REF_PREFIX}`);
  }
  const retail = await prisma.retailRequest.findFirst({
    where: { reference: ref },
    select: { id: true },
  });
  if (!retail) {
    console.log(JSON.stringify({ ok: false, error: "NOT_FOUND", ref }));
    return;
  }
  const returns = await prisma.returnRequest.findMany({
    where: {
      OR: [{ retailRequestId: retail.id }, { orderReference: ref }],
    },
    select: { id: true, reference: true },
  });
  for (const r of returns) {
    await prisma.returnRequestEvent.deleteMany({ where: { requestId: r.id } });
    await prisma.returnRequest.delete({ where: { id: r.id } });
  }
  const shipments = await prisma.shipment.findMany({
    where: { retailRequestId: retail.id },
    select: { id: true },
  });
  for (const s of shipments) {
    await prisma.shipmentEvent.deleteMany({ where: { shipmentId: s.id } });
  }
  await prisma.shipment.deleteMany({ where: { retailRequestId: retail.id } });
  await prisma.retailRequestLine.deleteMany({ where: { requestId: retail.id } });
  // Handoff events cascade on RetailRequest delete; explicit clear keeps cleanup idempotent.
  await prisma.retailHandoffEvent.deleteMany({ where: { requestId: retail.id } });
  await prisma.retailRequest.delete({ where: { id: retail.id } });
  console.log(
    JSON.stringify({
      ok: true,
      cleaned: ref,
      returnsRemoved: returns.map((r) => r.reference),
    })
  );
}

async function main() {
  if (has("list")) {
    await listTestRows();
    return;
  }
  if (has("cleanup")) {
    const ref = arg("ref");
    if (!ref) throw new Error("--ref required with --cleanup");
    await cleanup(ref);
    return;
  }

  const undelivered = has("undelivered");
  const product = await prisma.product.findFirst({
    where: { status: "published", retailPrice: { gte: 100 } },
    orderBy: { updatedAt: "desc" },
    select: {
      id: true,
      slug: true,
      nameAr: true,
      nameEn: true,
      retailPrice: true,
      currency: true,
    },
  });
  if (!product || product.retailPrice == null) {
    throw new Error("No published product ≥ $100");
  }

  const suffix = Math.random().toString(36).slice(2, 8).toUpperCase();
  const reference = `RO-TEST-${suffix}`;
  const unit = Number(product.retailPrice);
  const currency = product.currency || "USD";
  const deliveredAt = undelivered ? null : new Date(Date.now() - 2 * 24 * 60 * 60 * 1000);
  const publicToken = randomBytes(24).toString("hex");

  const retail = await prisma.retailRequest.create({
    data: {
      reference,
      locale: "ar",
      status: undelivered ? "in_shipping" : "completed",
      customerName: TEST_NAME,
      customerPhone: TEST_PHONE,
      customerNotes: "email:test-returns@rareoud.local\nSYNTHETIC_RETURNS_TEST",
      destinationCountry: "SY",
      subtotal: unit,
      currency,
      handoffPayloadJson: "{}",
      handoffMessageText: "SYNTHETIC_RETURNS_TEST",
      lines: {
        create: [
          {
            productId: product.id,
            productNameAr: product.nameAr,
            productNameEn: product.nameEn || product.nameAr,
            unitPriceSnapshot: unit,
            quantity: 1,
            lineTotal: unit,
            currency,
          },
        ],
      },
      shipments: {
        create: [
          {
            status: undelivered ? "IN_TRANSIT" : "DELIVERED",
            destCountry: "SY",
            recipientName: TEST_NAME,
            recipientPhone: TEST_PHONE,
            trackingNumber: `TEST-${suffix}`,
            publicToken,
            createdBy: "returns-create-test-order",
            deliveredAt: deliveredAt ?? undefined,
            priceCharged: 0,
            currency: "USD",
          },
        ],
      },
    },
    include: { shipments: true },
  });

  console.log(
    JSON.stringify(
      {
        ok: true,
        reference: retail.reference,
        phone: TEST_PHONE,
        customerName: TEST_NAME,
        productId: product.id,
        productSlug: product.slug,
        paidUsd: unit,
        shipmentStatus: retail.shipments[0]?.status,
        deliveredAt: retail.shipments[0]?.deliveredAt,
        undelivered,
      },
      null,
      2
    )
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
