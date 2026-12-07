/**
 * Upsert the Atheer Champ private atelier presentation and print its secret URL.
 * Usage: npx tsx scripts/seed-atelier-ath.ts
 */
import { copyFile, mkdir, access } from "node:fs/promises";
import path from "node:path";
import { ensureAtheerChampPresentation } from "@/lib/atelier/service";

async function ensureImages() {
  const destDir = path.join(process.cwd(), "public", "uploads", "atelier");
  const srcDir = path.join(process.cwd(), "assets", "atelier");
  await mkdir(destDir, { recursive: true });
  for (const name of ["ro-ath-01-face.jpg", "ro-ath-01-side.jpg"] as const) {
    const dest = path.join(destDir, name);
    try {
      await access(dest);
      continue;
    } catch {
      /* copy from repo assets */
    }
    const src = path.join(srcDir, name);
    await copyFile(src, dest);
  }
}

async function main() {
  await ensureImages();
  const row = await ensureAtheerChampPresentation();
  console.log(
    JSON.stringify(
      {
        id: row.id,
        modelNumber: row.modelNumber,
        status: row.status,
        pageUrl: row.pageUrl,
        token: row.publicToken,
        priceUsd: row.priceUsd,
        heroImagePath: row.heroImagePath,
        sideImagePath: row.sideImagePath,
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
    const { prisma } = await import("@/lib/db/prisma");
    await prisma.$disconnect();
  });
