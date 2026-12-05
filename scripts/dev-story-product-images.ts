/**
 * DEV ONLY — points the local seed products at licensed photos in
 * public/story/products (Pexels licence, docs/storefront/STORY-CREDITS.md).
 * Updates image paths only (no deletes); writes the previous paths to
 * backups/dev-story-product-images-<ts>.json so the change can be reverted.
 * Refuses to run unless DATABASE_URL points at localhost / 127.0.0.1.
 *
 *   node node_modules/tsx/dist/cli.mjs scripts/dev-story-product-images.ts
 */
import fs from "node:fs";
import path from "node:path";
import { PrismaClient } from "@prisma/client";

const url = process.env.DATABASE_URL ?? "";
if (!/@(localhost|127\.0\.0\.1)[:/]/.test(url) || process.env.NODE_ENV === "production") {
  console.error("Refusing: this script only runs against a local development database.");
  process.exit(2);
}

const dir = path.join(process.cwd(), "public", "story", "products");
const prisma = new PrismaClient();

async function main() {
  const files = fs.readdirSync(dir).filter((f) => f.endsWith(".webp"));
  const bySlug = new Map<string, string[]>();
  for (const f of files.sort()) {
    const slug = f.replace(/-\d+\.webp$/, "");
    bySlug.set(slug, [...(bySlug.get(slug) ?? []), `/story/products/${f}`]);
  }

  const backup: { id: string; path: string }[] = [];
  let updated = 0;
  for (const [slug, paths] of bySlug) {
    const product = await prisma.product.findUnique({
      where: { slug },
      select: { id: true, images: { orderBy: { sortOrder: "asc" }, select: { id: true, path: true, kind: true } } },
    });
    if (!product) continue;
    const imgs = product.images.filter((i) => (i.kind ?? "image") === "image");
    for (let k = 0; k < imgs.length; k++) {
      const next = paths[k % paths.length];
      if (imgs[k].path === next) continue;
      backup.push({ id: imgs[k].id, path: imgs[k].path });
      await prisma.productImage.update({ where: { id: imgs[k].id }, data: { path: next } });
      updated++;
    }
  }

  fs.mkdirSync("backups", { recursive: true });
  const out = path.join("backups", `dev-story-product-images-${Date.now()}.json`);
  fs.writeFileSync(out, JSON.stringify(backup, null, 2));
  console.log(`updated ${updated} image rows; previous paths saved to ${out}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
