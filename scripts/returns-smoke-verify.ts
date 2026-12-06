/**
 * Wrong-order probe for returns — no ReturnRequest rows written.
 *
 * Runs createReturnPolicy verify path with a fake reference. Expects
 * ORDER_VERIFY_FAILED (same opaque code for missing order / bad phone).
 *
 * Usage (on VPS web container or any host with prod DATABASE_URL):
 *   npx tsx scripts/returns-smoke-verify.ts
 *   SMOKE_PRODUCT_ID=<uuid> npx tsx scripts/returns-smoke-verify.ts
 */
import { prisma } from "../lib/db/prisma";
import { createReturnRequest } from "../lib/returns/request-service";

async function main() {
  const product =
    (process.env.SMOKE_PRODUCT_ID
      ? await prisma.product.findFirst({
          where: { id: process.env.SMOKE_PRODUCT_ID, status: "published" },
          select: { id: true, slug: true, retailPrice: true },
        })
      : null) ??
    (await prisma.product.findFirst({
      where: { status: "published" },
      orderBy: { updatedAt: "desc" },
      select: { id: true, slug: true, retailPrice: true },
    }));

  if (!product) {
    console.error("FAIL: no published product to probe against");
    process.exit(1);
  }

  const result = await createReturnRequest({
    productId: product.id,
    orderReference: "RO-SMOKE-INVALID-0000",
    customerName: "Smoke Probe",
    customerPhone: "+10000000000",
    claimKind: "DEFECT",
    reason: "smoke verify",
    detail: "read-only probe — must not create a row",
    locale: "ar",
    conditionOk: true,
    packagingOk: true,
    accessoriesOk: true,
  });

  if (result.ok) {
    console.error(
      "FAIL: probe unexpectedly created a return request",
      result.reference
    );
    process.exit(1);
  }

  if (result.error !== "ORDER_VERIFY_FAILED") {
    console.error(
      `FAIL: expected ORDER_VERIFY_FAILED, got ${result.error} (product=${product.slug})`
    );
    process.exit(1);
  }

  const created = await prisma.returnRequest.count({
    where: { orderReference: { equals: "RO-SMOKE-INVALID-0000", mode: "insensitive" } },
  });
  if (created > 0) {
    console.error("FAIL: smoke reference was persisted");
    process.exit(1);
  }

  console.log(
    `PASS: wrong order rejected as ORDER_VERIFY_FAILED (product=${product.slug}, price=${product.retailPrice})`
  );
}

main()
  .catch((e) => {
    console.error("FAIL:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
